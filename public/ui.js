// Shared UI: elements, router with Android back support, overlays, toasts, modals, avatars with costumes.
import { px } from './pixel.js';
import { Bee } from './bee.js';
import { sfx, haptic } from './fx.js';
import { mix } from './audio.js';
import * as V from './voice.js';
export { el, esc, shuffle } from './questions.js';
import { el, esc } from './questions.js';

export const $ = (s, r = document) => r.querySelector(s);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const app = () => $('#app');

// ---------- router ----------
const routes = [];
let current = null, overlays = [];
export const route = (pattern, fn) => routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '$'), fn });
export const here = () => location.hash.slice(1) || '/';
export function go(path, { replace = false } = {}) { if (here() === path) return render(); replace ? history.replaceState(null, '', '#' + path) : history.pushState(null, '', '#' + path); render(); }
export const ROOTS = new Set(['/home', '/parent', '/welcome']);
export function back() {
  if (overlays.length) { overlays[overlays.length - 1](); return true; }
  if (ROOTS.has(here())) return false;
  if (history.length > 1 && history.state !== 'root') history.back(); else go(isParent() ? '/parent' : '/home', { replace: true });
  return true;
}
let isParent = () => false; export const setParentCheck = f => (isParent = f);
let cleanup = [];
export const onLeave = fn => cleanup.push(fn);
// Call at the start of a route: the returned check turns true once the student has left it (a slow server reply must not pull them back).
export function leaving() { let left = false; onLeave(() => (left = true)); return () => left; }
export async function render() {
  cleanup.splice(0).forEach(f => { try { f(); } catch { } });
  closeAllOverlays(); V.stopAll();
  const path = here();
  dispatchEvent(new CustomEvent('eb-route', { detail: path }));   // every screen change, whether by link, go() or back
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { current = path; try { localStorage.setItem('eb.last', path); } catch { } window.scrollTo(0, 0); await r.fn(...m.slice(1).map(decodeURIComponent)); return; }
  }
  go('/home', { replace: true });
}
window.addEventListener('popstate', render);

// ---------- screen scaffold ----------
export function screen(cls, { title, backTo, right } = {}) {
  const s = el('section', 'scr ' + cls);
  if (title != null || backTo) {
    const h = el('header', 'topbar');
    const b = el('button', 'icon-btn', px('back', 26)); b.setAttribute('aria-label', 'Back'); b.dataset.sfx = 'back';
    b.onclick = () => (backTo ? go(backTo) : back());
    h.append(b, el('h1', '', esc(title || '')));
    if (right) h.append(right); else h.append(el('span', 'tb-gap'));
    s.append(h);
  }
  const host = app(); host.querySelector('.scr')?.remove(); host.append(s);
  return s;
}
export function toast(msg, ms = 2400) { let t = $('#toast'); if (!t) { t = el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); app().append(t); } t.innerHTML = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); }

// ---------- overlays (sheet + modal) close on Android back ----------
function pushOverlay(close) { overlays.push(close); return () => { overlays = overlays.filter(c => c !== close); }; }
export function closeAllOverlays() { [...overlays].reverse().forEach(c => c()); overlays = []; }
export function sheet(content, { onClose, cls = '' } = {}) {
  const scrim = el('div', 'scrim'), sh = el('div', 'sheet ' + cls); sh.setAttribute('role', 'dialog');
  const grab = el('button', 'sheet-grab', '<i></i>'); grab.setAttribute('aria-label', 'Close'); sh.append(grab, content);
  app().append(scrim, sh); requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); });
  let pop; const close = () => { pop(); sh.classList.remove('on'); scrim.classList.remove('on'); setTimeout(() => { sh.remove(); scrim.remove(); }, 250); onClose?.(); };
  pop = pushOverlay(close); scrim.onclick = close; grab.onclick = close;
  return { el: sh, close };
}
export function modal({ title = '', html = '', art = null, bee = null, buttons = [{ label: 'OK', value: true, cls: 'honey' }], sound = 'pop', dismiss = true }) {
  return new Promise(res => {
    const scrim = el('div', 'scrim on modal-scrim'), m = el('div', 'modal'); m.setAttribute('role', 'alertdialog');
    if (bee) { const b = el('div', 'modal-bee'); m.append(b); new Bee(b, bee).mood('joy', 1500); } else if (art) m.append(el('div', 'modal-art', px(art, 64)));
    if (title) m.append(el('h2', '', esc(title)));
    if (html) m.append(el('div', 'modal-body', html));
    const row = el('div', 'modal-btns');
    let pop; const done = v => { pop(); m.classList.add('out'); scrim.remove(); setTimeout(() => m.remove(), 180); res(v); };
    buttons.forEach(b => { const x = el('button', 'btn ' + (b.cls || ''), esc(b.label)); x.onclick = () => done(b.value); row.append(x); });
    m.append(row); app().append(scrim, m); sfx(sound);
    pop = pushOverlay(() => done(dismiss ? null : buttons[0].value));
    if (dismiss) scrim.onclick = () => done(null);
    row.querySelector('button')?.focus();
  });
}
export function confetti(n = 40) {
  if (mix.reduced) return;
  const c = ['#FFC83D', '#4CC26A', '#FF7A93', '#5BC0EB', '#8A63D2', '#FFE07A'];
  for (let i = 0; i < n; i++) { const d = el('i', 'confetti'); d.style.left = Math.random() * 100 + '%'; d.style.background = c[i % c.length]; d.style.animationDelay = Math.random() * .5 + 's'; d.style.animationDuration = 1.2 + Math.random() * .8 + 's'; app().append(d); setTimeout(() => d.remove(), 2600); }
}

// ---------- the student's bee with costumes ----------
const SLOT_ART = { hat_party: 'hatParty', hat_crown: 'crown', hat_wizard: 'hatWizard', hat_flower: 'hatFlower', face_shades: 'shades', neck_bow: 'bow', neck_scarf: 'scarf', back_cape: 'cape' };
export function avatar(host, id, equipped = {}, opts = {}) {
  host.classList.add('avatar'); host.innerHTML = '';
  const back = equipped.back ? el('div', 'cos cos-back', px(SLOT_ART[equipped.back], 64, '', { flat: true })) : null;
  if (back) host.append(back);
  const b = el('div', 'av-bee'); host.append(b);
  const bee = new Bee(b, id, opts);
  for (const slot of ['neck', 'face', 'head']) if (equipped[slot] && SLOT_ART[equipped[slot]]) host.append(el('div', 'cos cos-' + slot, px(SLOT_ART[equipped[slot]], 64, '', { flat: true })));
  return bee;
}
export const costumeArt = id => SLOT_ART[id];
export function stat(icon, value, label, cls = '') { const s = el('div', 'stat ' + cls, px(icon, 22) + `<b>${esc(value)}</b>`); s.setAttribute('aria-label', `${label}: ${value}`); return s; }
export const feel = (s, h = 'light') => { sfx(s); haptic(h); };

// Floating Pause / Stop control shown whenever Prof. Hexa is speaking (the classroom has its own controls).
export function installSpeechPill() {
  const pill = el('div', 'speech-pill'); pill.setAttribute('role', 'group'); pill.setAttribute('aria-label', 'Prof. Hexa is speaking');
  const lab = el('span', 'sp-lab', '<i class="sp-wave"><b></b><b></b><b></b></i><span>Prof. Hexa</span>');
  const pb = el('button', 'sp-btn', px('pause', 22)); pb.setAttribute('aria-label', 'Pause');
  const sb = el('button', 'sp-btn stop', '<i class="sq"></i>'); sb.setAttribute('aria-label', 'Stop');
  pill.append(lab, pb, sb); app().append(pill);
  pb.onclick = () => (V.state() === 'paused' ? V.resume() : V.pause());
  sb.onclick = () => V.stopAll();
  V.events.addEventListener('state', e => {
    const st = e.detail, inClass = !!document.querySelector('.scr.class') && !document.querySelector('.sheet.on');
    pill.classList.toggle('on', st !== 'idle' && !inClass);
    pill.classList.toggle('paused', st === 'paused');
    pb.innerHTML = px(st === 'paused' ? 'play' : 'pause', 22); pb.setAttribute('aria-label', st === 'paused' ? 'Resume' : 'Pause');
  });
}
