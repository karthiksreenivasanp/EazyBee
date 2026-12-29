// EazyBee AI edge function: mentor chat (RAG + student memory), TTS with cache, STT with language detection,
// spoken-answer checking, memory resolution and account deletion. The Sarvam key lives only in Supabase secrets.
import { createClient } from 'npm:@supabase/supabase-js@2.86.0';

const SARVAM = 'https://api.sarvam.ai';
const KEY = Deno.env.get('SARVAM_API_KEY') ?? '';
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const NO_CREDITS = 'The AI service has no credits left right now. Lessons still work; doubts and voice answers will return when the app owner tops up the AI account.';
const upstreamError = (what: string, status: number) => status === 402 || status === 403 ? json({ error: NO_CREDITS, code: 'ai_credits' }, 503) : json({ error: `${what} unavailable (${status})` }, 502);
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Prof. Hexa is the fixed teaching mentor: one voice persona per language (all verified against Sarvam bulbul:v4-flash).
export const LANGS: Record<string, { n: string; speaker: string }> = {
  'en-IN': { n: 'English', speaker: 'ritu_en_edtech' }, 'hi-IN': { n: 'Hindi', speaker: 'ishita_hi_edtech' },
  'bn-IN': { n: 'Bengali', speaker: 'roopa_bn_conversational' }, 'ta-IN': { n: 'Tamil', speaker: 'ritu_en_edtech' },
  'te-IN': { n: 'Telugu', speaker: 'kavitha_te_narration' }, 'kn-IN': { n: 'Kannada', speaker: 'chaitra_kn_narration' },
  'ml-IN': { n: 'Malayalam', speaker: 'ritu_en_edtech' }, 'mr-IN': { n: 'Marathi', speaker: 'neha_mr_narration' },
  'gu-IN': { n: 'Gujarati', speaker: 'pooja_gu_conversational' }, 'pa-IN': { n: 'Punjabi', speaker: 'harpreet_pa_narration' },
  'od-IN': { n: 'Odia', speaker: 'ritu_en_edtech' }
};
const TEACHERS: Record<string,{name:string;speaker:string;pitch:number;pace:number}>={
  hexa:{name:'Hexa',speaker:'ritu_en_edtech',pitch:.1,pace:.92},
  flora:{name:'Flora',speaker:'aparna_en_edtech',pitch:.45,pace:.99},
  orbit:{name:'Orbit',speaker:'sunny_en_social',pitch:-.5,pace:.93},
  mira:{name:'Mira',speaker:'sanchita_en_companion',pitch:-.3,pace:.97},
  jay:{name:'Jay',speaker:'shubh_enhi_ads',pitch:.15,pace:.92}
};
const guideFor=(id: unknown)=>typeof id==='string'&&Object.hasOwn(TEACHERS,id)?TEACHERS[id]:undefined;
const LIMITS: Record<string, number> = { chat: 120, tts: 600, stt: 200, check: 300 };

async function sha1(s: string) {
  const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// The gateway has already verified the JWT signature (verify_jwt = true), so the claims can be read without another network call.
function userOf(req: Request): { id: string } | null {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  try {
    const c = JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (c.role !== 'authenticated' || !c.sub || c.exp * 1000 < Date.now()) return null;
    return { id: c.sub };
  } catch { return null; }
}
async function allowed(uid: string, kind: string) {
  const { data, error } = await admin.rpc('ai_count', { p_user: uid, p_kind: kind, p_limit: LIMITS[kind] });
  return !error && data === true;
}
// Sarvam translate (https://api.sarvam.ai/translate): question to English for the knowledge search. null on any failure.
async function toEnglish(text: string, lang: string): Promise<string | null> {
  try {
    const r = await fetch(`${SARVAM}/translate`, { method: 'POST', headers: { 'api-subscription-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: text.slice(0, 1000), source_language_code: lang, target_language_code: 'en-IN' }) });
    if (!r.ok) { console.error('translate', r.status); return null; }
    const j = await r.json(); return typeof j.translated_text === 'string' && j.translated_text.trim() ? j.translated_text : null;
  } catch (e) { console.error('translate', String(e)); return null; }
}
async function detectLang(text: string): Promise<{ lang: string; script: string }> {
  try {
    const r = await fetch(`${SARVAM}/text-lid`, { method: 'POST', headers: { 'api-subscription-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ input: text.slice(0, 500) }) });
    const j = await r.json();
    if (r.ok && LANGS[j.language_code]) return { lang: j.language_code, script: j.script_code || '' };
  } catch { /* fall through */ }
  return { lang: 'en-IN', script: 'Latn' };
}

// ---------- chat ----------
async function chat(req: Request, uid: string, quota: Promise<boolean>) {
  const t0 = Date.now();
  const b = await req.json().catch(() => ({}));
  const text = String(b.text || '').trim().slice(0, 600);
  const mode = ['ask', 'simpler', 'why', 'checkin', 'followup'].includes(b.mode) ? b.mode : 'ask';
  const lessonId = String(b.lesson || ''), conceptId = b.concept ? String(b.concept) : null;
  if (!text && mode === 'ask') return json({ error: 'empty question' }, 400);
  const detP = LANGS[b.lang] ? Promise.resolve({ lang: b.lang as string, script: b.script || '' }) : text ? detectLang(text) : Promise.resolve({ lang: 'en-IN', script: 'Latn' });
  const { data: ctx, error: cErr } = await admin.rpc('mentor_context', { p_user: uid, p_lesson: lessonId, p_concept: conceptId, p_query: text || lessonId });
  if (cErr || !ctx?.lesson) return json({ error: 'unknown lesson' }, 400);
  type K = { id: string; name: string; summary: string; p: number };
  const concepts = ctx.concepts as K[], cIds = concepts.map(c => c.id);
  const focus = concepts.find(c => c.id === conceptId);
  type F = { id: number; src: string; body: string; score: number };
  let facts = ctx.facts as F[];
  const det = await detP;
  // The book is in English: a question in another language is translated for the search (the reply stays in the
  // student's language). Passages found this way come first; the original search fills the rest.
  if (text && det.lang !== 'en-IN') {
    const en = await toEnglish(text, det.lang);
    if (en) {
      const { data: more } = await admin.rpc('kb_search', { p_query: en, p_chapter: ctx.lesson.chapter, p_lesson: lessonId, p_k: 5 });
      const seen = new Set<number>(), all = [...((more as F[]) || []), ...facts].filter(f => !seen.has(f.id) && seen.add(f.id));
      facts = all.sort((a, b) => b.score - a.score).slice(0, 5);
    }
  }
  if (!(await quota)) return json({ error: 'daily limit reached, try again tomorrow' }, 429);
  const tCtx = Date.now() - t0;
  const weak = concepts.filter(c => c.p < 0.5).map(c => c.name);
  const L = LANGS[det.lang], les = ctx.lesson, stu = ctx.student || {};
  const replyLang = det.lang === 'en-IN' ? 'Reply in simple Indian English.'
    : det.script === 'Latn' ? `The student wrote ${L.n} in English letters. Reply in ${L.n} written in English letters (like they did), keeping science words in English.`
    : `Reply in simple ${L.n} in its own script. Keep key science words in English in brackets once, e.g. (magnet).`;
  const modeRule: Record<string, string> = {
    ask: 'Answer the student’s doubt.',
    simpler: 'The student did NOT understand. Explain again in a different, simpler way with one everyday analogy, then ask one tiny check question.',
    why: 'The student got a question wrong. In two short sentences explain why the right answer is right. Be kind.',
    checkin: 'Ask in one friendly sentence whether this part made sense.',
    followup: 'Earlier the student had a doubt listed under Open doubts. Check in on it with one short question they can answer.'
  };
  const sys = [
    `You are Prof. ${guideFor(b.teacher)?.name??'Hexa'}, a kind science professor in EazyBee for CBSE Class 6 Science (NCERT Curiosity). Never mention vendors or page numbers.`,
    `Student: Class ${stu.grade || 6}. Likes: ${(stu.interests || []).join(', ') || 'everyday life'}.`,
    `Topic: Chapter ${les.ch_no} ${les.ch_name}, lesson "${les.title}" (${les.book})${focus ? `, concept "${focus.name}": ${focus.summary}` : ''}.`,
    modeRule[mode],
    weak.length ? `Concepts this student has not mastered yet: ${weak.join('; ')}. Keep words very simple for these.` : 'The student is doing well here; you may add one short extra fact from the Book notes.',
    ctx.prereq.length ? `Builds on: ${ctx.prereq.map((p: K) => p.name + (p.p < 0.5 ? ' (not mastered yet: recap it in one line first)' : '')).join('; ')}.` : '',
    ctx.doubts.length ? `Open doubts from earlier: ${ctx.doubts.map((m: { body: string }) => m.body).join(' | ')}` : '',
    'Your reply is spoken aloud. 2 to 4 short sentences, at most 60 words. No lists, markdown or emojis.',
    'Start with exactly one mood tag: [happy], [think], [wow] or [wink].',
    'Use ONLY facts from the Book notes below or basic, certain science at Class 6 level. If the notes do not cover the question, say you are not sure and suggest asking their teacher. Never invent numbers, names or experiments. An analogy must not change the science.',
    'If the question is off-topic, answer in one harmless line and bring them back. Never ask for personal details. Refuse anything unsafe for a child.',
    replyLang,
    'Book notes:\n' + (facts.length ? facts.map((f, i) => `(${i + 1}) ${f.body}`).join('\n') : '(none found for this question)')
  ].filter(Boolean).join('\n');
  const msgs = [{ role: 'system', content: sys }];
  for (const h of (Array.isArray(b.history) ? b.history : []).slice(-6)) if ((h?.role === 'user' || h?.role === 'assistant') && h.content) msgs.push({ role: h.role, content: String(h.content).slice(0, 600) });
  msgs.push({ role: 'user', content: text || 'Explain this part to me.' });

  const up = await fetch(`${SARVAM}/v1/chat/completions`, { method: 'POST', headers: { 'api-subscription-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'sarvam-105b-conversations', messages: msgs, max_tokens: 260, temperature: 0.4, stream: true }) });
  if (!up.ok || !up.body) return upstreamError('mentor', up.status);
  const enc = new TextEncoder(); let full = '';
  const stream = new ReadableStream({
    async start(ctl) {
      const send = (ev: string, d: unknown) => ctl.enqueue(enc.encode(`event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`));
      send('meta', { lang: det.lang, script: det.script, sources: facts.map(f => ({ id: f.id, src: f.src })), grounded: facts.some(f => f.score > 0), ctx_ms: tCtx, upstream_ms: Date.now() - t0 - tCtx });
      const dec = new TextDecoder(); let buf = '';
      try {
        for await (const chunk of up.body!) {
          buf += dec.decode(chunk, { stream: true }); let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line.startsWith('data:')) continue;
            const d = line.slice(5).trim(); if (d === '[DONE]') continue;
            try { const t = JSON.parse(d).choices?.[0]?.delta?.content; if (t) { full += t; send('delta', { t }); } } catch { /* partial */ }
          }
        }
        send('done', { text: full });
      } catch (e) { send('error', { error: String(e) }); }
      ctl.close();
      if (mode === 'ask' && text) {
        const body = text.slice(0, 300);
        // @ts-ignore EdgeRuntime exists in Supabase Edge
        EdgeRuntime.waitUntil(admin.from('student_memory').insert({ student_id: uid, concept_id: focus?.id ?? cIds[0] ?? null, kind: 'doubt', body })
          .then(({ error }) => { if (error) console.error('memory', error.message); }));
      }
    }
  });
  return new Response(stream, { headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' } });
}

// ---------- tts (cached in Storage, returned as audio bytes) ----------
async function tts(req: Request) {
  const b = await req.json().catch(() => ({}));
  const text = String(b.text || '').trim().slice(0, 1200), lang = LANGS[b.lang] ? b.lang : 'en-IN';
  const guide=guideFor(b.teacher);
  const pace = guide?.pace ?? Math.min(1.3, Math.max(0.7, Number(b.pace) || 0.92));
  if (!text) return json({ error: 'empty text' }, 400);
  const v = guide??LANGS[lang];
  const pitch = guide?.pitch??0.1;
  const key = (await sha1(JSON.stringify([text, lang, v.speaker, pitch, pace, 'v4f-22k']))).slice(0, 24);
  const path = `${lang}/${key}.mp3`;
  const hit = guide?{data:null}:await admin.storage.from('tts').download(path);
  if (hit.data) return new Response(hit.data, { headers: { ...CORS, 'Content-Type': 'audio/mpeg', 'X-Cache': 'hit', 'X-Key': key } });
  const r = await fetch(`${SARVAM}/text-to-speech`, { method: 'POST', headers: { 'api-subscription-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language_code: lang, model: 'bulbul:v4-flash', speaker: v.speaker, pitch, pace, speech_sample_rate: 22050, enable_preprocessing: true, output_audio_codec: 'mp3' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.audios?.[0]) return upstreamError('voice', r.status);
  const bytes = Uint8Array.from(atob(j.audios.join('')), c => c.charCodeAt(0));
  // Live conversation audio is returned privately and never sent to the public lesson bucket.
  if(guide)return new Response(bytes,{headers:{...CORS,'Content-Type':'audio/mpeg','Cache-Control':'no-store'}});
  // @ts-ignore EdgeRuntime exists in Supabase Edge
  EdgeRuntime.waitUntil(admin.storage.from('tts').upload(path, bytes, { contentType: 'audio/mpeg', upsert: true }));
  return new Response(bytes, { headers: { ...CORS, 'Content-Type': 'audio/mpeg', 'X-Cache': 'miss', 'X-Key': key } });
}

// ---------- stt (auto language) ----------
async function stt(req: Request) {
  const fd = await req.formData();
  const file = fd.get('file');
  if (!(file instanceof File) || file.size < 800) return json({ error: 'no audio' }, 400);
  if (file.size > 3_000_000) return json({ error: 'audio too long' }, 413);
  // Phones record as "audio/webm;codecs=opus"; Sarvam accepts the type only without parameters, so send a clean copy.
  const base = (file.type || 'audio/webm').split(';')[0].trim().toLowerCase();
  const EXT: Record<string, string> = { 'audio/webm': 'webm', 'video/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav' };
  const type = base === 'video/webm' ? 'audio/webm' : EXT[base] ? base : 'audio/webm';
  const out = new FormData();
  out.append('file', new File([await file.arrayBuffer()], `a.${EXT[base] || 'webm'}`, { type }));
  out.append('model', 'saaras:v4');
  out.append('mode', 'transcribe');
  out.append('language_code', LANGS[String(fd.get('lang'))] ? String(fd.get('lang')) : 'unknown');
  const r = await fetch(`${SARVAM}/speech-to-text`, { method: 'POST', headers: { 'api-subscription-key': KEY }, body: out });
  const j = await r.json().catch(() => ({}));
  if (r.status === 400) { console.error('stt 400', type, file.size, JSON.stringify(j).slice(0, 200)); return json({ error: 'I could not hear that clearly. Try again, or tap Show answer.', code: 'stt_audio' }, 422); }
  if (!r.ok) return upstreamError('listening', r.status);
  const lang = LANGS[j.language_code] ? j.language_code : 'en-IN';
  return json({ transcript: j.transcript || '', lang, script: /[a-z]/i.test(j.transcript || '') && lang !== 'en-IN' ? 'Latn' : '' });
}

// ---------- spoken answer check ----------
const NUM: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const norm = (s: string) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9.\s-]/g, ' ').replace(/-/g, ' ')
  .replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/g, w => String(NUM[w])).replace(/\s+/g, ' ').trim();
function localMatch(answer: string, keys: string[], not: string[] = []): boolean | null {
  const a = ' ' + norm(answer) + ' ';
  if (!a.trim()) return false;
  for (const n of not) if (a.includes(' ' + norm(n) + ' ')) return false;
  for (const k of keys.map(norm).filter(Boolean)) if (a.includes(' ' + k + ' ')) return true;
  return null;
}
async function check(req: Request) {
  const b = await req.json().catch(() => ({}));
  const said = String(b.transcript || '').slice(0, 400);
  const { data: it } = await admin.from('items').select('id,qtype,payload').eq('id', String(b.item_id || '')).eq('status', 'live').maybeSingle();
  if (!it) return json({ error: 'unknown item' }, 400);
  const p = it.payload as Record<string, any>;
  const question = p.q || p.Q || '', answer = p.A || (Array.isArray(p.o) ? p.o[p.a] : p.a);
  const keys = (p.keys || [answer]).map(String);
  let ok = localMatch(said, keys, p.not || []), how = 'match';
  if (ok === null) {
    const r = await fetch(`${SARVAM}/v1/chat/completions`, { method: 'POST', headers: { 'api-subscription-key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'sarvam-105b-conversations', temperature: 0, max_tokens: 60, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: 'You grade a Class 6 student’s spoken answer (speech-to-text, any Indian language, may have errors). Reply only JSON {"ok":true|false}. ok=true only if the meaning matches the expected answer.' },
        { role: 'user', content: `Question: ${question}\nExpected: ${answer}\nStudent said: ${said}` }] }) });
    const j = await r.json().catch(() => ({}));
    try { ok = JSON.parse(String(j.choices?.[0]?.message?.content || '').replace(/^[^{]*/, '').replace(/[^}]*$/, '')).ok === true; how = 'judge'; } catch { ok = false; how = 'fallback'; }
  }
  return json({ ok, how, answer });
}

// ---------- memory: resolve doubts only once mastery shows it ----------
async function resolve(req: Request, uid: string) {
  const b = await req.json().catch(() => ({}));
  const { data: m } = await admin.from('concept_mastery').select('p_known').eq('student_id', uid).eq('concept_id', String(b.concept || '')).maybeSingle();
  if (!m || m.p_known < 0.6) return json({ resolved: 0, p_known: m?.p_known ?? null });
  const { data } = await admin.from('student_memory').update({ resolved: true }).eq('student_id', uid).eq('concept_id', b.concept).eq('resolved', false).select('id');
  return json({ resolved: data?.length || 0, p_known: m.p_known });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const route = new URL(req.url).pathname.split('/').filter(Boolean).pop();
  const user = userOf(req);
  if (!user) return json({ error: 'sign in first' }, 401);
  try {
    if (route === 'delete-account') { const { error } = await admin.auth.admin.deleteUser(user.id); return error ? json({ error: error.message }, 500) : json({ deleted: true }); }
    if (route === 'resolve') return await resolve(req, user.id);
    const kind = route === 'chat' ? 'chat' : route === 'tts' ? 'tts' : route === 'stt' ? 'stt' : route === 'check' ? 'check' : null;
    if (!kind) return json({ error: 'unknown route' }, 404);
    if (!KEY) return json({ error: 'AI is not configured on the server' }, 503);
    const quota = allowed(user.id, kind);
    if (kind === 'chat') return await chat(req, user.id, quota);
    if (!(await quota)) return json({ error: 'daily limit reached, try again tomorrow' }, 429);
    return kind === 'tts' ? await tts(req) : kind === 'stt' ? await stt(req) : await check(req);
  } catch (e) {
    console.error(route, (e as Error).message);
    return json({ error: 'server error' }, 500);
  }
});
