// Mentor voice. Audio comes from (1) files bundled in the app, (2) the public voice cache in cloud storage, or
// (3) the AI edge function. The mouth is driven only by the real audio that is playing (loudness + brightness),
// so lip sync stays right at every narration speed, and the mouth never moves without sound.
import { audioCtx, bus, mix, duck } from './audio.js';
import { sha1 } from './net.js';
import { CONFIG } from './config.js';
import { ttsPublicUrl, ttsFetch, stt } from './cloud.js';

// Prof. Hexa is the fixed teaching mentor: one voice persona per language (same table as the edge function).
export const VOICES = { 'en-IN': 'ritu_en_edtech', 'hi-IN': 'ishita_hi_edtech', 'bn-IN': 'roopa_bn_conversational', 'ta-IN': 'ritu_en_edtech', 'te-IN': 'kavitha_te_narration', 'kn-IN': 'chaitra_kn_narration', 'ml-IN': 'ritu_en_edtech', 'mr-IN': 'neha_mr_narration', 'gu-IN': 'pooja_gu_conversational', 'pa-IN': 'harpreet_pa_narration', 'od-IN': 'ritu_en_edtech' };
export const LANG_NAMES = { 'en-IN': 'English', 'hi-IN': 'हिन्दी', 'bn-IN': 'বাংলা', 'ta-IN': 'தமிழ்', 'te-IN': 'తెలుగు', 'kn-IN': 'ಕನ್ನಡ', 'ml-IN': 'മലയാളം', 'mr-IN': 'मराठी', 'gu-IN': 'ગુજરાતી', 'pa-IN': 'ਪੰਜਾਬੀ', 'od-IN': 'ଓଡ଼ିଆ' };
export const PACE = 0.92;
export const keyOf = (text, lang = 'en-IN') => sha1(JSON.stringify([String(text).trim(), lang, VOICES[lang] || VOICES['en-IN'], 0.1, PACE, 'v4f-22k'])).slice(0, 24);
let LOCAL = new Set();
export async function loadAudioIndex() { try { const r = await fetch('audio/index.json'); if (r.ok) LOCAL = new Set(await r.json()); } catch { } return LOCAL.size; }
export const hasLocal = (text, lang = 'en-IN') => LOCAL.has(lang + '/' + keyOf(text, lang));

const blobs = new Map();
async function sourceFor(text, lang) {
  const k = keyOf(text, lang);
  if (LOCAL.has(lang + '/' + k)) {
    const base = CONFIG.audioBase || 'local';
    return base === 'local' ? `audio/${lang}/${k}.mp3` : base === 'cloud' ? ttsPublicUrl(lang, k) : `${base.replace(/\/$/, '')}/${lang}/${k}.mp3`;
  }
  if (blobs.has(k)) return blobs.get(k);
  if (navigator.onLine === false) return null;
  const b = await ttsFetch(text, lang, PACE);
  const u = URL.createObjectURL(b); blobs.set(k, u); return u;
}
export function prefetch(lines, lang = 'en-IN') { lines.slice(0, 6).forEach(t => sourceFor(t, lang).catch(() => { })); }

// Rhubarb-style mouth shapes from audio features: X rest, A closed, B slight, C open, D wide, E round, F pucker.
function viseme(rms, bright) {
  if (rms < 0.018) return 'X';
  if (rms < 0.045) return bright > 0.5 ? 'B' : 'A';
  if (rms < 0.09) return bright > 0.42 ? 'C' : 'E';
  return bright > 0.38 ? 'D' : bright > 0.25 ? 'E' : 'F';
}
let current = null, token = 0, epoch = 0, paused = false;
// Speech state for the on-screen controls: 'idle' | 'speaking' | 'paused'
export const events = new EventTarget();
const emit = () => events.dispatchEvent(new CustomEvent('state', { detail: state() }));
export const state = () => (current ? (paused ? 'paused' : 'speaking') : 'idle');
export const speaking = () => !!current;
export const epochNow = () => epoch;
export function stop() {
  token++;
  if (current) { try { current.audio.pause(); } catch { } current.end(); }
}
// Stop this line and anything queued after it (a whole answer).
export function stopAll() { epoch++; paused = false; stop(); emit(); }
export function setSpeed(s) { mix.speed = s; if (current) current.audio.playbackRate = s; }
export function pause() { if (!current) return; paused = true; current.audio.pause(); emit(); }
export function resume() { if (!current) return; paused = false; current.audio.play().catch(() => { }); emit(); }

// Speaks one line. Resolves true when it played to the end, false when stopped or no audio was available.
export async function say(text, bee, { lang = 'en-IN', onStart } = {}) {
  const my = ++token;
  if (current) { try { current.audio.pause(); } catch { } current.end(); }
  let src = null; try { src = await sourceFor(text, lang); } catch { src = null; }
  if (my !== token) return false;
  if (!src) return false;
  const c = audioCtx();
  const audio = new Audio(); audio.crossOrigin = 'anonymous'; audio.preload = 'auto'; audio.src = src;
  audio.playbackRate = mix.speed; audio.preservesPitch = true; audio.mozPreservesPitch = true; audio.webkitPreservesPitch = true;
  const node = c.createMediaElementSource(audio), an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.35;
  node.connect(an); an.connect(bus('voice'));
  const td = new Float32Array(an.fftSize), fd = new Uint8Array(an.frequencyBinCount);
  const binHz = c.sampleRate / an.fftSize, lo = Math.floor(300 / binHz), mid = Math.floor(2000 / binHz), hi = Math.floor(5000 / binHz);
  let raf = 0, resolve;
  const done = new Promise(r => (resolve = r));
  const self = { audio, ended: false, end: (ok = false) => { if (self.ended) return; self.ended = true; cancelAnimationFrame(raf); bee?.talking(false); bee?.el?.parentElement?.style.setProperty('--vlevel', 0); duck(false); try { node.disconnect(); an.disconnect(); } catch { } if (current === self) { current = null; paused = false; emit(); } resolve(ok); } };
  current = self; paused = false;
  const tick = () => {
    if (self.ended) return;
    an.getFloatTimeDomainData(td); let s = 0; for (let i = 0; i < td.length; i++) s += td[i] * td[i];
    const rms = Math.sqrt(s / td.length) / Math.max(0.2, mix.voice);
    an.getByteFrequencyData(fd); let a = 0, b = 0; for (let i = lo; i < mid; i++) a += fd[i]; for (let i = mid; i < hi; i++) b += fd[i];
    bee?.setV(audio.paused ? 'X' : viseme(rms, b / (a + b + 1)));
    bee?.el?.parentElement?.style.setProperty('--vlevel', audio.paused ? 0 : Math.min(1, rms * 9).toFixed(2));
    raf = requestAnimationFrame(tick);
  };
  audio.onplaying = () => { bee?.talking(true); duck(true); cancelAnimationFrame(raf); tick(); emit(); onStart?.(); };
  audio.onpause = () => { bee?.setV('X'); };
  audio.onended = () => self.end(true);
  audio.onerror = () => self.end(false);
  try { await audio.play(); } catch { self.end(false); }
  return done;
}

// ---------- microphone ----------
let stream = null;
export async function listen({ maxMs = 8000, onLevel } = {}) {
  stream = stream && stream.active ? stream : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const c = audioCtx(), an = c.createAnalyser(); an.fftSize = 512;
  const srcN = c.createMediaStreamSource(stream); srcN.connect(an);
  const buf = new Uint8Array(an.fftSize);
  let heard = false, quietSince = 0, stopped = false;
  const result = new Promise(res => { rec.onstop = () => { srcN.disconnect(); res(new Blob(parts, { type: rec.mimeType || 'audio/webm' })); }; });
  const end = () => { if (!stopped) { stopped = true; try { rec.stop(); } catch { } } };
  rec.start(100);
  const t0 = performance.now();
  const tick = () => {
    if (stopped) return;
    an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += (v - 128) ** 2;
    const lvl = Math.sqrt(s / buf.length) / 40; onLevel?.(Math.min(1, lvl));
    const now = performance.now();
    if (lvl > 0.12) { heard = true; quietSince = 0; } else if (heard && !quietSince) quietSince = now;
    if ((heard && quietSince && now - quietSince > 1200) || now - t0 > maxMs) return end();
    requestAnimationFrame(tick);
  };
  tick();
  return { stop: end, result };
}
export const transcribe = (blob, lang) => stt(blob, lang);
export function releaseMic() { stream?.getTracks().forEach(t => t.stop()); stream = null; }
