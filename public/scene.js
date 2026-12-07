// Pixel-art story engine. A concept story = backdrop + cast + beats grouped by teaching step.
// Coordinates are on a 160×100 stage; sprites are 12×12 pixel art drawn at `scale` stage units per pixel.
import { px, hasArt } from './pixel.js';
import { artHTML, hdIdle } from './hdart.js';
import { ambientHTML } from './ambient.js';
import { backdropURL, edgeColors } from './tiles.js';
import { beeSVG } from './bee.js';
import { mix } from './audio.js';
import { sfx, haptic } from './fx.js';

const W = 160, H = 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fast = () => mix.reduced;
const dur = ms => (fast() ? 1 : ms);
const PART = { vapor: ['#FFFFFF', -1, 0], rain: ['#5BC0EB', 1, 0], spark: ['#FFE07A', 0, 0], dots: ['#8A63D2', 0, 0], bubbles: ['#9FE0FF', -1, 0], wind: ['#DDEEFF', 0, 1], heat: ['#F28C28', -1, 0], husk: ['#B07A45', 1, 0], drip: ['#3E8EDE', 1, 0], settle: ['#6B4423', 1, 0], pull: ['#E5484D', 0, 0] };

export class Scene {
  constructor(host, story) {
    this.story = story; this.host = host; this.actors = {}; this.alive = true; this.loops = [];
    host.innerHTML = '';
    this.stage = document.createElement('div'); this.stage.className = `stage bg-${story.bg || 'sky'}`;
    this.stage.innerHTML = '<i class="st-deco"></i><svg class="st-svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet"></svg><div class="st-cap" aria-live="polite"></div>';
    // pixel backdrop on the 160×100 board; letterbox bands continue its top and bottom rows
    const bg = story.bg || 'sky', edge = edgeColors(bg);
    this.bg = document.createElement('img'); this.bg.className = 'st-bg'; this.bg.alt = ''; this.bg.src = backdropURL(bg);
    this.amb = document.createElement('div'); this.amb.className = 'st-amb'; this.amb.setAttribute('aria-hidden', 'true'); this.amb.innerHTML = ambientHTML(bg);
    this.stage.prepend(this.bg, this.amb); this.stage.style.background = `linear-gradient(${edge.top} 50%, ${edge.bottom} 50%)`;
    this.stage.classList.add('st-in');                                    // the scene opens with an iris
    host.append(this.stage);
    this.svg = this.stage.querySelector('.st-svg'); this.cap = this.stage.querySelector('.st-cap');
    const entering = new Set(story.beats.filter(b => b[1] === 'in').map(b => b[2]));
    for (const [id, a] of Object.entries(story.cast)) this.add(id, a, !entering.has(id));
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage);
  }
  // The story is drawn on a 160×100 board, scaled to fit the stage and centred (letterboxed) when the stage is taller.
  get unit() { return Math.min(this.stage.clientWidth / W, (this.stage.clientHeight || this.stage.clientWidth * H / W) / H); }
  get ox() { return (this.stage.clientWidth - W * this.unit) / 2; }
  get oy() { return ((this.stage.clientHeight || this.stage.clientWidth * H / W) - H * this.unit) / 2; }
  // every actor idles on its own wrapper (story moves transform .actor and .a-body, so the two never fight);
  // a per-actor offset keeps several actors from moving in step
  art(name, size, id = '') {
    const bee = name.startsWith('bee:'), n = bee || hasArt(name) ? name : 'star', off = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997 * 3;
    const inner = bee ? beeSVG(name.slice(4), { mouth: false }) : artHTML(n, size, { delay: off });
    return `<span class="idle idle-${bee ? 'bob' : hdIdle(n)}" style="--d:${(-off).toFixed(2)}s">${inner}</span>`;
  }
  add(id, [art, x, y, scale = 3, flip = 0], visible) {
    const el = document.createElement('div'); el.className = 'actor' + (visible ? '' : ' hidden'); el.dataset.id = id;
    el.innerHTML = `<div class="a-body">${this.art(art, 48, id)}</div>`;
    this.stage.append(el);
    this.actors[id] = { el, art, x, y, scale, flip, rot: 0 };
    this.place(id);
  }
  place(id) {
    const a = this.actors[id], u = this.unit || 2, s = 12 * a.scale * u;
    Object.assign(a.el.style, { width: s + 'px', height: s + 'px', left: (this.ox + a.x * u - s / 2) + 'px', top: (this.oy + a.y * u - s / 2) + 'px' });
    a.el.querySelector('.a-body').style.transform = `scaleX(${a.flip ? -1 : 1}) rotate(${a.rot}deg)`;
  }
  layout() { const u = this.unit, b = { left: this.ox + 'px', top: this.oy + 'px', width: W * u + 'px', height: H * u + 'px' }; Object.assign(this.bg.style, b); Object.assign(this.amb.style, b); for (const id in this.actors) this.place(id); this.declutter(); }
  anim(el, frames, ms, opts = {}) { if (fast()) { const last = frames[frames.length - 1]; Object.assign(el.style, last); return sleep(1); } return el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards', ...opts }).finished.catch(() => { }); }
  async move(id, x, y, ms = 700) {
    const a = this.actors[id]; if (!a) return;
    const u = this.unit, dx = (x - a.x) * u, dy = (y - a.y) * u;
    await this.anim(a.el, [{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px,${dy}px)` }], dur(ms), { easing: 'ease-in-out' });
    a.x = x; a.y = y; a.el.getAnimations().forEach(an => an.cancel()); this.place(id);
  }
  tag(id, text, cls) {
    const a = this.actors[id]; if (!a) return;
    a.el.querySelector('.' + cls)?.remove();
    const t = document.createElement('span'); t.className = cls; t.textContent = text; a.el.append(t);
    if (cls === 'a-say') setTimeout(() => t.remove(), 2600);
    if (cls === 'a-label') this.declutter();
  }
  // Labels that would overlap are stacked into alternate rows so every word stays readable.
  declutter() {
    const labels = [...this.stage.querySelectorAll('.actor:not(.hidden) .a-label')];
    labels.forEach(l => (l.style.marginTop = '0px'));
    const boxes = labels.map(l => ({ l, r: l.getBoundingClientRect() })).sort((a, b) => a.r.left - b.r.left);
    for (let i = 1; i < boxes.length; i++) for (let j = 0; j < i; j++) {
      const A = boxes[j], Bx = boxes[i], ra = A.l.getBoundingClientRect(), rb = Bx.l.getBoundingClientRect();
      if (rb.left < ra.right - 1 && ra.left < rb.right - 1 && rb.top < ra.bottom - 1 && ra.top < rb.bottom - 1) Bx.l.style.marginTop = (parseFloat(Bx.l.style.marginTop) + ra.bottom - rb.top + 2) + 'px';
    }
  }
  particles(type, x, y, n = 6) {
    const [color, vy, vx] = PART[type] || PART.spark, u = this.unit;
    for (let i = 0; i < Math.min(14, n); i++) {
      const p = document.createElement('i'); p.className = 'st-p' + (type === 'bubbles' ? ' round' : '');
      p.style.cssText = `left:${this.ox + (x + (Math.random() - .5) * 14) * u}px;top:${this.oy + (y + (Math.random() - .5) * 6) * u}px;background:${color};width:${u * 2}px;height:${u * (type === 'wind' ? 1 : 2)}px`;
      this.stage.append(p);
      const dx = (vx ? vx * 40 : (Math.random() - .5) * (type === 'spark' ? 40 : 12)) * u, dy = (vy ? vy * 26 : (Math.random() - .5) * 30) * u;
      p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: fast() ? 300 : 900 + Math.random() * 500, delay: fast() ? 0 : i * 70, easing: 'ease-out', fill: 'forwards' }).finished.then(() => p.remove()).catch(() => p.remove());
    }
  }
  drawLine(points, color = '#2B1D0E', arrow = false) {
    const ns = 'http://www.w3.org/2000/svg', l = document.createElementNS(ns, 'polyline');
    l.setAttribute('points', points.map(p => p.join(',')).join(' ')); l.setAttribute('fill', 'none'); l.setAttribute('stroke', color);
    l.setAttribute('stroke-width', '1.6'); l.setAttribute('stroke-linecap', 'round'); l.setAttribute('stroke-dasharray', '400'); l.setAttribute('stroke-dashoffset', fast() ? '0' : '400');
    if (arrow) { l.setAttribute('marker-end', 'url(#st-arrow)'); if (!this.svg.querySelector('#st-arrow')) this.svg.insertAdjacentHTML('afterbegin', '<defs><marker id="st-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0L6,3L0,6z" fill="#2B1D0E"/></marker></defs>'); }
    this.svg.append(l);
    if (!fast()) l.animate([{ strokeDashoffset: 400 }, { strokeDashoffset: 0 }], { duration: 900, fill: 'forwards', easing: 'ease-out' });
    return sleep(dur(500));
  }
  loop(el, frames, ms) { if (fast()) return; this.loops.push(el.animate(frames, { duration: ms, iterations: Infinity, easing: 'ease-in-out' })); }

  async beat([, op, ...a]) {
    const A = this.actors[a[0]], el = A?.el, body = el?.querySelector('.a-body');
    switch (op) {
      case 'in': el.classList.remove('hidden'); sfx('pop'); return this.anim(el, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], dur(420));
      case 'out': await this.anim(el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], dur(320)); el.classList.add('hidden'); el.getAnimations().forEach(x => x.cancel()); return;
      case 'move': return this.move(a[0], a[1], a[2], a[3] || 700);
      case 'scale': { const s = a[1]; await this.anim(body, [{ transform: `scale(1)` }, { transform: `scale(${s / A.scale})` }], dur(a[2] || 500)); A.scale = s; body.getAnimations().forEach(x => x.cancel()); this.place(a[0]); return; }
      case 'spin': return this.anim(body, [{ transform: `rotate(0deg)` }, { transform: `rotate(${a[1]}deg)` }], dur(a[2] || 900), { easing: 'ease-in-out', fill: 'none' });
      case 'label': this.tag(a[0], a[1], 'a-label'); return sleep(dur(250));
      case 'say': this.tag(a[0], a[1], 'a-say'); sfx('chirp'); return sleep(dur(500));
      case 'glow': el.classList.add('glow'); sfx('sparkle'); return sleep(dur(300));
      case 'shake': haptic('light'); return this.anim(body, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8%)' }, { transform: 'translateX(8%)' }, { transform: 'translateX(-5%)' }, { transform: 'translateX(0)' }], dur(420), { fill: 'none' });
      case 'swap': body.innerHTML = this.art(a[1], 48, a[0]); A.art = a[1]; return this.anim(body, [{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], dur(300), { fill: 'none' });
      case 'emit': this.particles(a[0], a[1], a[2], a[3]); if (['rain', 'drip', 'bubbles'].includes(a[0])) sfx('splash'); else if (a[0] === 'spark') sfx('sparkle'); return sleep(dur(450));
      case 'arrow': return this.drawLine([[a[0], a[1]], [a[2], a[3]]], '#2B1D0E', true);
      case 'line': return this.drawLine(a[0], a[1]);
      case 'orbit': { const [, cx, cy, r, ms = 3000] = a; const u = this.unit; A.x = cx; A.y = cy - r; this.place(a[0]); const fr = []; for (let k = 0; k <= 12; k++) { const t = k / 12 * Math.PI * 2; fr.push({ transform: `translate(${Math.sin(t) * r * u}px,${(1 - Math.cos(t)) * r * u}px)` }); } this.loop(el, fr, ms); return sleep(dur(400)); }
      case 'attract': case 'repel': {
        const B = this.actors[a[1]]; if (!B) return;
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, gap = 6 * Math.max(A.scale, B.scale);
        if (op === 'attract') { await Promise.all([this.move(a[0], mx - gap * Math.sign(B.x - A.x || 1), A.y, 600), this.move(a[1], mx + gap * Math.sign(B.x - A.x || 1), B.y, 600)]); this.particles('spark', mx, my, 6); sfx('clink'); haptic('medium'); }
        else { const d = Math.sign(B.x - A.x || 1) * 14; await Promise.all([this.move(a[0], A.x - d, A.y, 500), this.move(a[1], B.x + d, B.y, 500)]); sfx('bad'); haptic('light'); }
        return;
      }
      case 'grow': { const stages = a[1], each = (a[2] || 1500) / stages.length; for (const s of stages) { body.innerHTML = this.art(s, 48, a[0]); A.art = s; sfx('grow'); haptic('light'); await this.anim(body, [{ transform: 'scale(.4)' }, { transform: 'scale(1)' }], dur(Math.min(600, each)), { fill: 'none' }); await sleep(dur(each / 2)); } return; }
      case 'level': { let g = el.querySelector('.a-level'); if (!g) { g = document.createElement('i'); g.className = 'a-level'; g.innerHTML = '<b></b>'; el.append(g); } g.firstChild.style.height = Math.round(a[1] * 100) + '%'; return sleep(dur(500)); }
      case 'tap': return this.waitTap(a[0], a[1]);
      case 'tint': el.style.setProperty('--tint', a[1]); el.classList.add('tinted'); return sleep(dur(200));
      case 'caption': this.cap.textContent = a[0]; this.cap.classList.remove('on'); void this.cap.offsetWidth; this.cap.classList.add('on'); return sleep(dur(300));
      case 'sway': this.loop(body, [{ transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-6deg)' }], a[1] || 2000); return sleep(dur(200));
      case 'squash': return this.anim(body, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.25,.7)' }, { transform: 'scale(.9,1.15)' }, { transform: 'scale(1,1)' }], dur(500), { fill: 'none' });
      case 'fade': return this.anim(el, [{ opacity: 1 }, { opacity: .35 }], dur(500));
    }
  }
  // Interactive beat: the story waits for the student to tap the object (or moves on after 8 s).
  waitTap(id, text) {
    const A = this.actors[id]; if (!A) return;
    this.cap.textContent = text; this.cap.classList.add('on', 'ask');
    A.el.classList.add('tapme');
    return new Promise(res => {
      const go = () => { clearTimeout(t); A.el.classList.remove('tapme'); this.cap.classList.remove('ask'); sfx('pop'); this.particles('spark', A.x, A.y, 8); A.el.removeEventListener('pointerdown', go); res(); };
      const t = setTimeout(go, 8000);
      A.el.addEventListener('pointerdown', go);
    });
  }
  async playStep(i) {
    for (const b of this.story.beats.filter(b => b[0] === i)) { if (!this.alive) return; await this.beat(b); }
  }
  async playAll() { const steps = [...new Set(this.story.beats.map(b => b[0]))]; for (const s of steps) { await this.playStep(s); await sleep(dur(700)); } }
  destroy() { this.alive = false; this.ro.disconnect(); this.loops.forEach(l => l.cancel()); this.host.innerHTML = ''; }
}
