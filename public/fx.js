// Feel layer: every touch gets a sound, a haptic tick and a pixel burst. 8-bit sounds are synthesized (no files).
import { audioCtx, bus } from './audio.js';
// effects play on the effects bus; an OfflineAudioContext (tests) renders straight to its own output
const out = c => (typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext) ? c.destination : bus('sfx');

export const prefs = { sound: true, haptics: true, music: false };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('eb.fx') || '{}')); } catch { }
export const savePrefs = () => { try { localStorage.setItem('eb.fx', JSON.stringify(prefs)); } catch { } };

// ---------- sounds ----------
const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };
function tone(c, at, f, d, { type = 'square', vol = .05, to = null, attack = .004 } = {}) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0005, at + d);
  o.connect(g).connect(out(c)); o.start(at); o.stop(at + d + .03);
}
function noise(c, at, d, { vol = .04, hp = 1200 } = {}) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(out(c)); s.start(at);
}
const jitter = () => 1 + (Math.random() - .5) * .08;
export const SFX = {
  tap: (c, t) => tone(c, t, 880 * jitter(), .05, { vol: .035 }),
  pop: (c, t) => tone(c, t, 520 * jitter(), .08, { to: 1100, vol: .05, type: 'triangle' }),
  select: (c, t) => { tone(c, t, N.E5, .05); tone(c, t + .045, N.A5, .07); },
  toggle: (c, t) => tone(c, t, N.G5, .06, { type: 'triangle', vol: .06 }),
  back: (c, t) => tone(c, t, 700, .08, { to: 350, vol: .04 }),
  whoosh: (c, t) => noise(c, t, .22, { vol: .05, hp: 900 }),
  good: (c, t) => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(c, t + i * .07, f, .12, { vol: .05 })); tone(c, t + .3, N.E6, .25, { type: 'triangle', vol: .04 }); },
  bad: (c, t) => { tone(c, t, 260, .14, { to: 200, type: 'triangle', vol: .07 }); tone(c, t + .12, 200, .2, { to: 150, type: 'triangle', vol: .06 }); },
  coin: (c, t) => { tone(c, t, N.B5, .06); tone(c, t + .06, N.E6, .18); },
  flip: (c, t) => { noise(c, t, .09, { vol: .04, hp: 2500 }); tone(c, t + .05, 600, .06, { to: 1200, type: 'triangle', vol: .03 }); },
  unlock: (c, t) => [N.G4, N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(c, t + i * .08, f, i === 4 ? .35 : .1, { vol: .05 })),
  levelup: (c, t) => { [N.C5, N.C5, N.C5, N.C5, N.G4, N.A4, N.C5, N.A4, N.C5].forEach((f, i) => tone(c, t + [0, .1, .2, .3, .45, .6, .75, .85, .95][i], f * (i > 5 ? 1.335 : 1), .12, { vol: .05 })); },
  lock: (c, t) => { tone(c, t, 180, .06, { vol: .06 }); tone(c, t + .07, 140, .09, { vol: .06 }); },
  mic: (c, t) => { tone(c, t, N.C5, .06, { type: 'sine', vol: .08 }); tone(c, t + .07, N.G5, .08, { type: 'sine', vol: .08 }); },
  micoff: (c, t) => { tone(c, t, N.G5, .06, { type: 'sine', vol: .08 }); tone(c, t + .07, N.C5, .08, { type: 'sine', vol: .08 }); },
  buzz: (c, t) => { const f = 180 * jitter(); tone(c, t, f, .25, { type: 'sawtooth', vol: .025, to: f * 1.15 }); },
  chirp: (c, t) => { const f = 900 * jitter(); tone(c, t, f, .07, { type: 'triangle', to: f * 1.6, vol: .05 }); tone(c, t + .08, f * 1.3, .07, { type: 'triangle', to: f * 2, vol: .05 }); },
  combo: (c, t) => [N.E5, N.G5, N.B5, N.E6].forEach((f, i) => tone(c, t + i * .05, f, .07, { vol: .04 })),
  streak: (c, t) => { noise(c, t, .3, { vol: .03, hp: 400 }); [N.C5, N.G5, N.C6].forEach((f, i) => tone(c, t + .1 + i * .09, f, .14, { vol: .05 })); },
  hint: (c, t) => { tone(c, t, N.A5, .05, { type: 'sine', vol: .06 }); tone(c, t + .1, N.A5, .05, { type: 'sine', vol: .06 }); },
  // story stage: a magnet snapping on, a plant growing, water, a glint of light
  clink: (c, t) => { tone(c, t, 1760, .05, { type: 'triangle', vol: .07 }); tone(c, t + .03, 2637, .09, { type: 'triangle', vol: .04 }); noise(c, t, .03, { vol: .03, hp: 4000 }); },
  grow: (c, t) => [N.C5, N.E5, N.G5].forEach((f, i) => tone(c, t + i * .06, f, .09, { type: 'triangle', vol: .05, to: f * 1.06 })),
  splash: (c, t) => { noise(c, t, .18, { vol: .05, hp: 1500 }); tone(c, t + .02, 900, .12, { type: 'sine', to: 420, vol: .05 }); },
  sparkle: (c, t) => [N.E6, N.G6, N.E6 * 2].forEach((f, i) => tone(c, t + i * .05, f, .06, { type: 'sine', vol: .035 }))
};
export function sfx(name) {
  if (!prefs.sound) return;
  try { const c = audioCtx(); (SFX[name] || SFX.tap)(c, c.currentTime + .005); } catch { }
}

// ---------- haptics (Capacitor Haptics on the phone, vibrate() in browsers) ----------
const H = { light: 10, medium: 22, heavy: 40, success: [12, 60, 18], error: [30, 50, 30] };
export function haptic(kind = 'light') {
  if (!prefs.haptics) return;
  try {
    const P = window.Capacitor?.Plugins?.Haptics;
    if (P) {
      if (kind === 'success' || kind === 'error') return P.notification({ type: kind === 'success' ? 'SUCCESS' : 'ERROR' });
      return P.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
    }
    navigator.vibrate?.(H[kind] || 10);
  } catch { }
}
export const feel = (s, h = 'light') => { sfx(s); haptic(h); };

// ---------- pixel particles ----------
const COLORS = ['#FFC83D', '#FFE07A', '#4CC26A', '#5BC0EB', '#FF7A93', '#8A63D2'];
export function burst(x, y, { n = 8, colors = COLORS, spread = 46, size = 6, life = 520, host = document.getElementById('app') } = {}) {
  const r = host.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'pxp';
    const a = Math.PI * 2 * i / n + Math.random() * .6, d = spread * (.6 + Math.random() * .6);
    p.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-duration:${life}ms`;
    host.appendChild(p); setTimeout(() => p.remove(), life + 50);
  }
}
export function stars(el, n = 14) { const b = el.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, { n, spread: 90, size: 8, life: 800, colors: ['#FFC83D', '#FFE07A', '#FFFFFF', '#4CC26A'] }); }

// Honey drops fly from an element to the honey counter
export function flyHoney(fromEl, toEl, n = 6) {
  const app = document.getElementById('app'), a = app.getBoundingClientRect();
  const f = fromEl.getBoundingClientRect(), t = toEl.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'honeydrop';
    d.style.left = (f.left + f.width / 2 - a.left) + 'px'; d.style.top = (f.top + f.height / 2 - a.top) + 'px';
    d.style.setProperty('--tx', (t.left + t.width / 2 - f.left - f.width / 2) + 'px');
    d.style.setProperty('--ty', (t.top + t.height / 2 - f.top - f.height / 2) + 'px');
    d.style.animationDelay = i * 70 + 'ms';
    app.appendChild(d); setTimeout(() => { d.remove(); sfx('coin'); }, 700 + i * 70);
  }
}
export function countUp(el, from, to, ms = 700) {
  const t0 = performance.now();
  const step = now => { const p = Math.min(1, (now - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ---------- global touch feedback ----------
// Every button: springy press (CSS), sound by data-sfx (default tap), light haptic, small pixel burst.
export function installTouch() {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('button, .tap');
    if (!b || b.disabled) return;
    const s = b.dataset.sfx || (b.classList.contains('opt') || b.classList.contains('chip') || b.classList.contains('pick') ? 'pop' : 'tap');
    if (s !== 'none') sfx(s);
    haptic(b.classList.contains('big') ? 'medium' : 'light');
    burst(e.clientX, e.clientY, { n: 6, spread: 26, size: 5, life: 380 });
    b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing');
  }, { passive: true });
  document.addEventListener('animationend', e => e.target.classList?.remove('boing'));
}
