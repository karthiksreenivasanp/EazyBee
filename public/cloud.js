// Cloud layer: Supabase auth, cached state, offline outbox, realtime, content updates and the AI edge function.
// Only the publishable key is shipped; every privileged action runs in database functions or the edge function.
import { createClient } from './vendor/supabase.js';
import { CONFIG } from './config.js';

// Every database call gets a 15 s limit, so a stalled mobile connection shows "try again" instead of spinning for ever.
function timedFetch(url, opts = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(new DOMException('Request timeout', 'TimeoutError')), 15000);
  opts.signal?.addEventListener('abort', () => c.abort(opts.signal.reason));
  return fetch(url, { ...opts, signal: c.signal }).finally(() => clearTimeout(t));
}
export const sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'eb.auth' }, global: { fetch: timedFetch } });
const FN = `${CONFIG.supabaseUrl}/functions/v1/ai`;
const ls = { get: (k, d = null) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
export const uuid = () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
export const localDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const listeners = new Set();
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = what => listeners.forEach(f => { try { f(what); } catch (e) { console.error(e); } });

// ---------- auth ----------
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function newStudentCode() { const b = crypto.getRandomValues(new Uint8Array(8)); let s = ''; for (const x of b) s += ALPHA[x % 32]; return `BEE-${s.slice(0, 4)}-${s.slice(4)}`; }
export const normCode = c => String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^BEE/, '').replace(/[IL]/g, '1').replace(/O/g, '0');
const codeEmail = c => { const n = normCode(c); return n.length === 8 ? `bee-${n.slice(0, 4)}-${n.slice(4)}@students.eazybee.app`.toLowerCase() : null; };
const friendly = e => { const m = String(e?.message || e || ''); return /Invalid login/i.test(m) ? 'That ID or password is not right.' : /already registered/i.test(m) ? 'That account already exists.' : /fetch|network/i.test(m) ? 'No internet connection.' : /Password/i.test(m) ? 'Password must be at least 6 characters.' : m || 'Something went wrong.'; };

export const me = { user: null, role: null, student: null, guardian: null };
export async function studentSignup({ name, password, grade = 6, bee, interests = [] }) {
  for (let i = 0; i < 4; i++) {
    const code = newStudentCode();
    const { data, error } = await sb.auth.signUp({ email: codeEmail(code), password });
    if (error && /already registered/i.test(error.message)) continue;
    if (error) throw new Error(friendly(error));
    if (!data.session) throw new Error('Sign-up needs confirmation; ask a grown-up.');
    const r = await sb.rpc('ensure_student', { p_profile: { name, grade, bee, interests } });
    if (r.error) throw new Error(friendly(r.error));
    await whoAmI(); return r.data;
  }
  throw new Error('Could not make an ID, please try again.');
}
export async function studentLogin(code, password) {
  const email = codeEmail(code); if (!email) throw new Error('Student ID looks like BEE-XXXX-XXXX.');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error));
  const r = await sb.rpc('ensure_student', { p_profile: {} }); if (r.error) throw new Error(friendly(r.error));
  await whoAmI(); return r.data;
}
export async function guardianSignup({ email, password, name }) {
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { role: 'guardian' } } });
  if (error) throw new Error(friendly(error));
  if (!data.session) throw new Error('Check your email to confirm, then sign in.');
  const r = await sb.rpc('ensure_guardian', { p_name: name }); if (r.error) throw new Error(friendly(r.error));
  await whoAmI();
}
export async function guardianLogin(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error));
  await whoAmI();
  if (me.role !== 'guardian') { const r = await sb.rpc('ensure_guardian', { p_name: email.split('@')[0] }); if (r.error) { await sb.auth.signOut(); throw new Error('This is a student account. Use the Student sign-in.'); } await whoAmI(); }
}
// Google sign-in works only when the project has the Google provider switched on (needs a Google Cloud client).
export async function googleAvailable() {
  try { const r = await fetch(`${CONFIG.supabaseUrl}/auth/v1/settings`, { headers: { apikey: CONFIG.supabaseKey } }); return !!(await r.json()).external?.google; } catch { return false; }
}
export async function googleLogin() {
  const native = !!window.Capacitor?.isNativePlatform?.();
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: native ? 'in.eazybee.app://auth' : location.origin + location.pathname } });
  if (error) throw new Error(friendly(error));
}
export async function whoAmI() {
  const { data } = await sb.auth.getSession();
  me.user = data.session?.user || null; me.role = null; me.student = null; me.guardian = null;
  if (!me.user) return me;
  if (me.user.email?.endsWith('@students.eazybee.app') && S.student?.id === me.user.id) { me.role = 'student'; me.student = S.student; return me; }
  if (me.user.email?.endsWith('@students.eazybee.app')) {
    me.role = 'student';
    const { data: s } = await sb.from('students').select('*').eq('id', me.user.id).maybeSingle();
    me.student = s || ls.get('eb.cache')?.student || null;
  } else {
    const { data: g } = await sb.from('guardians').select('*').eq('id', me.user.id).maybeSingle();
    if (g) { me.role = 'guardian'; me.guardian = g; }
    else { const { data: s } = await sb.from('students').select('*').eq('id', me.user.id).maybeSingle(); if (s) { me.role = 'student'; me.student = s; } }
  }
  return me;
}
// A saved session can outlive its account (deleted on the server). Checked in the background after start-up;
// returns true when the account is gone and the session was cleared.
export async function verifyAccount() {
  if (!me.user || navigator.onLine === false) return false;
  const { error } = await sb.auth.getUser();
  if (!(error && (error.status === 401 || error.status === 403 || /does not exist|not found/i.test(error.message)))) return false;
  stopRealtime(); await sb.auth.signOut({ scope: 'local' }).catch(() => { }); ls.del('eb.cache'); ls.del('eb.outbox'); outbox = [];
  Object.assign(S, { student: null, lessons: {}, chapters: {}, terms: {}, exams: {}, mastery: {}, memory: {}, inventory: [], achievements: [] });
  me.user = me.role = me.student = me.guardian = null; return true;
}
export async function logout() { stopRealtime(); await sb.auth.signOut(); ls.del('eb.cache'); ls.del('eb.outbox'); me.user = me.role = me.student = me.guardian = null; }

// ---------- student state (cached for offline) ----------
export const S = ls.get('eb.cache', null) || { student: null, lessons: {}, chapters: {}, terms: {}, exams: {}, mastery: {}, memory: {}, inventory: [], achievements: [], updated: 0 };
const saveCache = () => { S.updated = Date.now(); ls.set('eb.cache', S); };
export async function loadState() {
  if (me.role !== 'student') return S;
  const { data, error } = await sb.rpc('my_snapshot');
  if (error) throw error;
  if (!data) return S;
  S.student = data.student;
  S.lessons = Object.fromEntries(data.lessons.map(r => [r.lesson_id, r]));
  S.chapters = Object.fromEntries(data.chapters.map(r => [r.chapter_id, r]));
  S.terms = Object.fromEntries(data.terms.map(r => [r.term, r]));
  S.exams = Object.fromEntries((data.exams || []).map(r => [r.exam, r]));
  S.mastery = data.mastery;
  S.memory = Object.fromEntries(data.memory.map(r => [r.item_id, r]));
  S.inventory = data.inventory; S.achievements = data.achievements;
  saveCache(); emit('state'); return S;
}
const mergeState = st => { if (st) { S.student = { ...S.student, ...st }; saveCache(); emit('state'); } };
export async function updateProfile(p) {
  const { data, error } = await sb.from('students').update({ ...p, updated_at: new Date().toISOString() }).eq('id', me.user.id).select().single();
  if (error) throw new Error(friendly(error)); mergeState(data); return data;
}

// ---------- outbox: answers and finished sessions survive offline, sent in order, idempotent on the server ----------
let outbox = ls.get('eb.outbox', []), flushing = null;
export const pending = () => outbox.length;
function enqueue(op) { outbox.push(op); ls.set('eb.outbox', outbox); }
export function flush() {
  if (flushing) return flushing;
  // the reset is chained after assignment, so a flush that finds nothing to do can never leave `flushing` stuck
  flushing = drain().finally(() => { flushing = null; emit('outbox'); });
  return flushing;
}
async function drain() {
  await null;
  while (outbox.length && navigator.onLine !== false) {
    const op = outbox[0]; let r;
    try { r = op.t === 'attempts' ? await sb.rpc('submit_attempts', { p_attempts: op.a }) : await sb.rpc('finish_session', op.a); }
    catch { break; }
    if (r.error && /fetch|network|Failed|timeout/i.test(r.error.message)) break;
    outbox.shift(); ls.set('eb.outbox', outbox);
    if (r.error) { console.warn('dropped', op.t, r.error.message); continue; }
    if (r.data?.state) mergeState(r.data.state);
    waiters.get(op.k)?.(r.data); waiters.delete(op.k);
  }
}
setInterval(() => { if (outbox.length) flush(); }, 30000);
const waiters = new Map();
const send = (t, a, ms = 6000) => new Promise(res => {
  const k = uuid(); enqueue({ t, a, k }); waiters.set(k, res);
  flush(); setTimeout(() => { if (waiters.has(k)) { waiters.delete(k); res(null); } }, ms);
});
// attempts: [{item_id, response, mode, ms, hints, p_pred, session_id, session_kind, session_ref}] → server results or null offline
export function submitAttempts(list) { return send('attempts', list.map(a => ({ id: a.id || uuid(), client_at: new Date().toISOString(), ...a }))); }
export async function finishSession(id, kind, ref, extra = {}) {
  const r = await send('finish', { p_id: id, p_kind: kind, p_ref: ref, p_local_day: localDay(), p_extra: extra }, 9000);
  if (r) await loadState().catch(() => { });
  return r;
}
window.addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });

export async function rpc(fn, args) { const { data, error } = await sb.rpc(fn, args); if (error) throw new Error(friendly(error)); if (data?.state) mergeState(data.state); return data; }
export async function saveMemory(itemId, card) {
  S.memory[itemId] = { ...card, item_id: itemId }; saveCache();
  const { error } = await sb.from('item_memory').upsert({ student_id: me.user.id, item_id: itemId, stability: card.stability, difficulty: card.difficulty, due: card.due, last_review: card.last_review, reps: card.reps, lapses: card.lapses, updated_at: new Date().toISOString() });
  if (error) console.warn('memory', error.message);
}

// ---------- realtime ----------
let chan = null;
export function startRealtime() {
  if (chan || me.role !== 'student') return;
  chan = sb.channel('me-' + me.user.id)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'students', filter: `id=eq.${me.user.id}` }, p => mergeState(p.new))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'inventory', filter: `student_id=eq.${me.user.id}` }, p => { if (!S.inventory.includes(p.new.item_id)) { S.inventory.push(p.new.item_id); saveCache(); emit('state'); } })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'student_achievements', filter: `student_id=eq.${me.user.id}` }, p => { if (!S.achievements.includes(p.new.achievement_id)) { S.achievements.push(p.new.achievement_id); saveCache(); emit('achievement:' + p.new.achievement_id); } })
    .subscribe();
}
export function stopRealtime() { if (chan) { sb.removeChannel(chan); chan = null; } }

// ---------- content: bundled copy, cached copy, cloud updates ----------
export async function loadContent() {
  let best = ls.get('eb.content', null);
  const bundled = await fetch('data/content.json').then(r => r.json()).catch(() => null);
  if (!best || (bundled && bundled.version > best.version)) best = bundled;
  return best;
}
export async function checkContentUpdate(current) {
  try {
    const { data, error } = await sb.from('content_meta').select('version').eq('key', 'sci6').single();
    if (error || !data || data.version <= current.version) return null;
    const { data: full } = await sb.from('content_meta').select('bundle').eq('key', 'sci6').single();
    if (!full?.bundle?.chapters) return null;
    ls.set('eb.content', full.bundle); return full.bundle;
  } catch { return null; }
}
export async function fetchTable(name, q = s => s) { const { data, error } = await q(sb.from(name).select('*')); if (error) throw new Error(friendly(error)); return data; }

// ---------- AI edge function ----------
async function token() { const { data } = await sb.auth.getSession(); return data.session?.access_token; }
async function call(route, body, form = false) {
  const t = await token(); if (!t) throw new Error('Please sign in again.');
  const r = await fetch(`${FN}/${route}`, { method: 'POST', headers: { Authorization: `Bearer ${t}`, apikey: CONFIG.supabaseKey, ...(form ? {} : { 'Content-Type': 'application/json' }) }, body: form ? body : JSON.stringify(body) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `AI error ${r.status}`); }
  return r;
}
// Streams the mentor's answer: onMeta({lang,sources}), onDelta(text) ; resolves the full text.
export async function mentorChat(body, { onMeta, onDelta, signal } = {}) {
  const t = await token(); if (!t) throw new Error('Please sign in again.');
  const r = await fetch(`${FN}/chat`, { method: 'POST', signal, headers: { Authorization: `Bearer ${t}`, apikey: CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `Mentor error ${r.status}`); }
  const dec = new TextDecoder(), rd = r.body.getReader(); let buf = '', full = '';
  for (;;) {
    const { value, done } = await rd.read(); if (done) break;
    buf += dec.decode(value, { stream: true }); let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const blk = buf.slice(0, i); buf = buf.slice(i + 2);
      const ev = blk.match(/^event: (\w+)/m)?.[1], d = blk.match(/^data: (.*)$/m)?.[1]; if (!ev || !d) continue;
      const j = JSON.parse(d);
      if (ev === 'meta') onMeta?.(j); else if (ev === 'delta') { full += j.t; onDelta?.(j.t, full); } else if (ev === 'error') throw new Error(j.error); else if (ev === 'done') full = j.text || full;
    }
  }
  return full;
}
export const ttsPublicUrl = (lang, key) => `${CONFIG.supabaseUrl}/storage/v1/object/public/tts/${lang}/${key}.mp3`;
export async function ttsFetch(text, lang, pace) { return (await call('tts', { text, lang, pace })).blob(); }
export async function stt(blob, lang) { const fd = new FormData(); fd.append('file', blob, 'a.' + (blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm')); if (lang) fd.append('lang', lang); return (await call('stt', fd, true)).json(); }
export async function checkSpoken(itemId, transcript) { return (await call('check', { item_id: itemId, transcript })).json(); }
export async function resolveDoubts(concept) { try { return await (await call('resolve', { concept })).json(); } catch { return null; } }
export async function deleteAccount() { const j = await (await call('delete-account', {})).json(); await logout(); return j; }

// ---------- app releases (private distribution) ----------
export async function latestRelease() {
  const { data } = await sb.from('app_releases').select('*').eq('active', true).order('version_code', { ascending: false }).limit(1).maybeSingle();
  return data;
}

// ---------- live remote config (seasons, banners, announcements) ----------
export const CFG = ls.get('eb.cfg', {});
let cfgChan = null;
export async function loadConfig(onApply) {
  const apply = () => { ls.set('eb.cfg', CFG); onApply?.(CFG); };
  apply();
  try {
    const { data, error } = await sb.from('app_config').select('key,value,active,starts_at,ends_at');
    const now = Date.now(), live = r => r.active && (!r.starts_at || Date.parse(r.starts_at) <= now) && (!r.ends_at || Date.parse(r.ends_at) > now);
    if (!error) { for (const k of Object.keys(CFG)) delete CFG[k]; for (const r of data) if (live(r)) CFG[r.key] = r.value; apply(); }
  } catch { }
  if (!cfgChan) cfgChan = sb.channel('app-config').on('postgres_changes', { event: '*', schema: 'public', table: 'app_config' }, () => loadConfig(onApply)).subscribe();
}
