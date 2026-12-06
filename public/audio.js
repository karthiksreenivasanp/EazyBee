// Sound system: one AudioContext, three volume buses (music, effects, voice), music ducking while the mentor speaks,
// a small procedural chiptune loop, and the narration speed setting.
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

// ---------- background music: gentle pentatonic loop, scheduled ahead in small chunks ----------
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
const MEL = [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 4, 7, 6, 4, 5, 3, 2, 4, 5, 7, 6, 5, 4, 2, 3, 2, 1, 0, 1, 2, 0, -1];
const BASS = [0, 0, 3, 3, 4, 4, 0, 0];
let music = null;
function note(c, at, f, d, type, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, at + d);
  o.connect(g).connect(buses.music); o.start(at); o.stop(at + d + 0.05);
}
export function startMusic(tempo = 92) {
  if (music || mix.music <= 0) return;
  const c = audioCtx(), step = 60 / tempo / 2; let i = 0, next = c.currentTime + 0.1;
  music = setInterval(() => {
    if (document.hidden) return;
    while (next < c.currentTime + 0.6) {
      const m = MEL[i % MEL.length];
      if (m >= 0) note(c, next, SCALE[m] * (i % 64 >= 32 ? 1 : 1), step * 1.6, 'triangle', 0.05);
      if (i % 4 === 0) note(c, next, SCALE[BASS[(i / 4) % BASS.length]] / 2, step * 3.5, 'square', 0.018);
      next += step; i++;
    }
  }, 200);
}
export function stopMusic() { clearInterval(music); music = null; }
