// Sound system: one AudioContext, three volume buses (music, effects, voice), music ducking while the mentor speaks,
// EazyBee's own chiptune songs (songs.js) played on GBA-style voices, and the narration speed setting.
import { SONGS, compile, freq } from './songs.js';
let ctx = null, master = null; const buses = {};
const KEY = 'eb.mix';
export const mix = Object.assign({ music: 0.35, sfx: 0.8, voice: 1, speed: 1, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })());
export function saveMix() { try { localStorage.setItem(KEY, JSON.stringify(mix)); } catch { } applyMix(); document.documentElement.classList.toggle('reduced', !!mix.reduced); }
export function audioCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.connect(ctx.destination);
    for (const b of ['music', 'sfx', 'voice']) { buses[b] = ctx.createGain(); buses[b].connect(master); }
    applyMix();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => { });
  return ctx;
}
export const bus = name => (audioCtx(), buses[name]);
let ducked = false;
function applyMix() {
  if (!ctx) return;
  const t = ctx.currentTime;
  buses.music.gain.setTargetAtTime(mix.music * (ducked ? 0.25 : 1), t, 0.08);
  buses.sfx.gain.setTargetAtTime(mix.sfx, t, 0.02);
  buses.voice.gain.setTargetAtTime(mix.voice, t, 0.02);
}
export function duck(on) { ducked = !!on; applyMix(); }
document.documentElement.classList.toggle('reduced', !!mix.reduced);

// ---------- music: GBA-style voices (pulse lead, thin pulse arpeggio, triangle bass, noise drums) ----------
const waves = new WeakMap();                                   // pulse waves per context: duty 25 % (lead) and 12.5 % (arpeggio)
function pulse(c, duty) {
  if (!waves.has(c)) waves.set(c, {});
  const w = waves.get(c);
  if (!w[duty]) { const n = 48, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty); w[duty] = c.createPeriodicWave(re, im); }
  return w[duty];
}
let noiseBuf = null;
function noise(c) { if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function voice(c, dest, e, at, len) {
  const g = c.createGain(); g.connect(dest);
  if (e.v === 'drum') {
    if (e.hit === 'k') { const o = c.createOscillator(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.12); g.gain.setValueAtTime(0.22, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16); o.connect(g); o.start(at); o.stop(at + 0.18); return; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), d = e.hit === 's' ? 0.12 : 0.035;
    f.type = e.hit === 's' ? 'bandpass' : 'highpass'; f.frequency.value = e.hit === 's' ? 1900 : 7000;
    g.gain.setValueAtTime(e.hit === 's' ? 0.1 : 0.035, at); g.gain.exponentialRampToValueAtTime(0.001, at + d);
    s.buffer = noise(c); s.connect(f).connect(g); s.start(at); s.stop(at + d + 0.02); return;
  }
  const o = c.createOscillator(), vol = { lead: 0.085, arp: 0.03, bass: 0.13 }[e.v], end = at + len * 0.92;
  if (e.v === 'bass') o.type = 'triangle'; else o.setPeriodicWave(pulse(c, e.v === 'lead' ? 0.25 : 0.125));
  o.frequency.setValueAtTime(freq(e.note), at);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.008); g.gain.setTargetAtTime(vol * 0.7, at + 0.03, 0.08);
  g.gain.setTargetAtTime(0, end, 0.03); o.connect(g); o.start(at); o.stop(end + 0.2);
}
const compiled = {};
const song = n => (compiled[n] ||= compile(SONGS[n]));
// Schedules `seconds` of a song (looping) into any context from time t0, starting at loop step `from`.
export function scheduleSong(c, dest, name, t0, seconds, from = 0) {
  const s = song(name), total = Math.ceil(seconds / s.step);
  for (let k = 0; k < total; k++) {
    const st = (from + k) % s.steps, at = t0 + k * s.step;
    for (const e of s.events) if (e.at === st) voice(c, dest, e, at, e.len * s.step);
  }
  return from + total;
}
// Live playback: one song at a time, scheduled a little ahead; switching fades the old one out.
// setSong() names the song for the current screen; it starts playing once startMusic() has run (after a tap).
let playing = null, wanted = 'home';
export const currentSong = () => playing?.name || null;
export function setSong(name) { wanted = name; if (playing && playing.name !== name) playSong(name); }
// started after the screen has drawn, so setting up the voices never delays the first paint
export function startMusic() { const go = () => playSong(wanted); (window.requestIdleCallback || (f => setTimeout(f, 200)))(go, { timeout: 600 }); }
function playSong(name) {
  if (!SONGS[name] || mix.music <= 0 || playing?.name === name) return;
  const c = audioCtx(), g = c.createGain(); g.connect(buses.music); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + 0.4);
  stopMusic();
  const p = { name, g, step: 0, next: c.currentTime + 0.08 };
  p.timer = setInterval(() => {
    if (document.hidden) return;
    while (p.next < c.currentTime + 0.5) { p.step = scheduleSong(c, g, name, p.next, song(name).step, p.step); p.next += song(name).step; }
  }, 120);
  playing = p;
}
export function stopMusic() {
  if (!playing) return;
  const { g, timer } = playing, t = ctx.currentTime; clearInterval(timer);
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.35); setTimeout(() => g.disconnect(), 900);
  playing = null;
}
