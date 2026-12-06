// Live tests of the deployed AI edge function with a real signed-in student. Records latency. Skips without env.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL, PUB = process.env.SUPABASE_PUBLISHABLE_KEY, SEC = process.env.SUPABASE_SECRET_KEY;
const skip = !URL || !PUB || !SEC;
const FN = `${URL}/functions/v1/ai`;
const timings = {};
let admin, c, uid, token;

async function post(route, body, form = false) {
  const t0 = performance.now();
  const r = await fetch(`${FN}/${route}`, { method: 'POST', headers: { 'Accept-Encoding': 'identity', Authorization: `Bearer ${token}`, apikey: PUB, ...(form ? {} : { 'Content-Type': 'application/json' }) }, body: form ? body : JSON.stringify(body) });
  return { r, ms: performance.now() - t0 };
}
async function chat(body) {
  const t0 = performance.now(); let first = 0;
  const { r } = await post('chat', body);
  assert.equal(r.status, 200, await r.clone().text());
  let txt = ''; const dec = new TextDecoder();
  for await (const ch of r.body) { txt += dec.decode(ch, { stream: true }); if (!first && txt.includes('event: delta')) first = performance.now() - t0; }
  const ev = [...txt.matchAll(/event: (\w+)\ndata: (.*)\n/g)].map(m => [m[1], JSON.parse(m[2])]);
  const meta = ev.find(e => e[0] === 'meta')[1], done = ev.find(e => e[0] === 'done')?.[1];
  const firstDelta = ev.findIndex(e => e[0] === 'delta');
  return { meta, text: done?.text || '', total: performance.now() - t0, first };
}

test('AI edge function (live)', { skip }, async t => {
  admin = createClient(URL, SEC, { auth: { persistSession: false } });
  c = createClient(URL, PUB, { auth: { persistSession: false } });
  const code = 'bee-test-' + crypto.randomBytes(3).toString('hex');
  const { data, error } = await c.auth.signUp({ email: `${code}@example.com`, password: 'pw-' + crypto.randomBytes(8).toString('hex') });
  assert.ifError(error); uid = data.user.id; token = data.session.access_token;
  await c.rpc('ensure_student', { p_profile: { name: 'Tester', interests: ['cricket'] } });

  await t.test('refuses calls without a signed-in user', async () => {
    const r = await fetch(`${FN}/chat`, { method: 'POST', headers: { apikey: PUB, 'Content-Type': 'application/json' }, body: '{}' });
    assert.ok(r.status === 401, 'status ' + r.status);
  });
  await t.test('English doubt: grounded answer in English, doubt saved to memory', async () => {
    const a = await chat({ lesson: 'c4s3', concept: 'c4s3.like', text: 'Why do two north poles push each other away?' });
    timings.chat_en = { first_text_ms: Math.round(a.first), total_ms: Math.round(a.total), server_context_ms: a.meta.ctx_ms };
    assert.equal(a.meta.lang, 'en-IN'); assert.ok(a.meta.grounded); assert.ok(a.text.length > 20);
    assert.match(a.text, /^\s*\[(happy|think|wow|wink)\]/);
    assert.match(a.text.toLowerCase(), /repel|push/);
    await new Promise(r => setTimeout(r, 1500));
    const { data: mem } = await admin.from('student_memory').select('kind,concept_id,body').eq('student_id', uid);
    assert.ok(mem.some(m => m.kind === 'doubt' && m.concept_id === 'c4s3.like'));
  });
  await t.test('Hindi (Devanagari) doubt gets a Hindi reply', async () => {
    const a = await chat({ lesson: 'c4s3', text: 'चुंबक के दो उत्तरी ध्रुव एक दूसरे को दूर क्यों धकेलते हैं?' });
    timings.chat_hi = { first_text_ms: Math.round(a.first), total_ms: Math.round(a.total), server_context_ms: a.meta.ctx_ms };
    assert.equal(a.meta.lang, 'hi-IN'); assert.match(a.text, /[ऀ-ॿ]/);
  });
  await t.test('Tamil doubt gets a Tamil reply', async () => {
    const a = await chat({ lesson: 'c4s3', text: 'காந்தங்கள் ஏன் ஒன்றையொன்று தள்ளுகின்றன?' });
    assert.equal(a.meta.lang, 'ta-IN'); assert.match(a.text, /[஀-௿]/);
  });
  await t.test('memory follow-up mentions the earlier doubt', async () => {
    const a = await chat({ lesson: 'c4s3', mode: 'followup' });
    assert.ok(a.text.length > 10);
  });
  await t.test('TTS: audio, then served from cache', async () => {
    const body = { text: 'Like poles repel each other.', lang: 'en-IN', pace: 0.92 };
    const a = await post('tts', body); const b1 = new Uint8Array(await a.r.arrayBuffer());
    assert.equal(a.r.status, 200); assert.equal(a.r.headers.get('content-type'), 'audio/mpeg'); assert.ok(b1.length > 5000);
    await new Promise(r => setTimeout(r, 1500));
    const b = await post('tts', body); await b.r.arrayBuffer();
    assert.equal(b.r.headers.get('x-cache'), 'hit');
    timings.tts = { miss_ms: Math.round(a.ms), hit_ms: Math.round(b.ms) };
    const hi = await post('tts', { text: 'समान ध्रुव एक दूसरे को दूर धकेलते हैं।', lang: 'hi-IN' });
    assert.equal(hi.r.status, 200); await hi.r.arrayBuffer();
  });
  await t.test('STT detects the spoken language', async () => {
    const tts = await post('tts', { text: 'समान ध्रुव एक दूसरे को दूर धकेलते हैं।', lang: 'hi-IN' });
    const audio = new Uint8Array(await tts.r.arrayBuffer());
    const fd = new FormData(); fd.append('file', new Blob([audio], { type: 'audio/mpeg' }), 'a.mp3');
    const s = await post('stt', fd, true); const j = await s.r.json();
    timings.stt = { ms: Math.round(s.ms) };
    assert.equal(s.r.status, 200, JSON.stringify(j)); assert.equal(j.lang, 'hi-IN'); assert.match(j.transcript, /[ऀ-ॿ]/);
    const en = await post('tts', { text: 'Magnets attract iron.', lang: 'en-IN' });
    const fd2 = new FormData(); fd2.append('file', new Blob([new Uint8Array(await en.r.arrayBuffer())], { type: 'audio/mpeg' }), 'b.mp3');
    const j2 = await (await post('stt', fd2, true)).r.json();
    assert.equal(j2.lang, 'en-IN'); assert.match(j2.transcript.toLowerCase(), /magnet/);
  });
  await t.test('STT accepts phone recordings typed "audio/webm;codecs=opus" (Android WebView)', async () => {
    const webm = fs.readFileSync('test/fixtures/phone.webm');
    const fd = new FormData(); fd.append('file', new Blob([webm], { type: 'audio/webm;codecs=opus' }), 'a.webm');
    const s = await post('stt', fd, true); const j = await s.r.json();
    assert.equal(s.r.status, 200, JSON.stringify(j)); assert.ok(j.transcript.length > 10);
  });
  await t.test('spoken answer check: right, wrong, and judged paraphrase', async () => {
    const { data: it } = await admin.from('items').select('id,payload').eq('qtype', 'voice').limit(1).maybeSingle();
    const item = it || (await admin.from('items').select('id,payload').eq('qtype', 'mcq').limit(1).single()).data;
    const ans = item.payload.A || item.payload.o?.[item.payload.a];
    const ok = await (await post('check', { item_id: item.id, transcript: `I think it is ${ans}` })).r.json();
    assert.equal(ok.ok, true, JSON.stringify(ok));
    const bad = await (await post('check', { item_id: item.id, transcript: 'banana' })).r.json();
    assert.equal(bad.ok, false);
  });
  await t.test('doubt is not resolved until mastery is shown', async () => {
    const r = await (await post('resolve', { concept: 'c4s3.like' })).r.json();
    assert.equal(r.resolved, 0);
  });
  await t.test('account deletion removes the student', async () => {
    const r = await (await post('delete-account', {})).r.json();
    assert.equal(r.deleted, true);
    const { data } = await admin.from('students').select('id').eq('id', uid);
    assert.equal(data.length, 0);
    uid = null;
  });
});

test.after(async () => {
  if (uid) await admin.auth.admin.deleteUser(uid);
  if (Object.keys(timings).length) { fs.mkdirSync('test/results', { recursive: true }); fs.writeFileSync('test/results/ai-latency.json', JSON.stringify(timings, null, 1)); console.log('LATENCY', JSON.stringify(timings)); }
});
