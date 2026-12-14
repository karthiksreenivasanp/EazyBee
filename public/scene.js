import { scaleStory, growthPose, travel } from './scale.js';
// Pixel-art story engine. A concept story = backdrop + cast + beats grouped by teaching step.
// Coordinates are on a 160×100 stage; sprites are 12×12 pixel art drawn at `scale` stage units per pixel.
import { px, hasArt } from './pixel.js';
import { artHTML } from './hdart.js';
import { place as situate } from './env.js';
import { valleyEdges } from './valley.js';
import { backdropURL, backdropLayers } from './tiles.js';
import { weatherLayer } from './habitat.js';
import { beeSVG } from './bee.js';
import { mix } from './audio.js';
import { sfx, haptic } from './fx.js';

// Separate drawn parts let the cap come off and the nib leave an ink mark.
const openPen = `<svg viewBox="0 0 40 40" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#FFFDF6" stroke="#3B2316" d="M2 29h34v9H2z"/>
  <path class="ink-trace" fill="none" stroke="#2E86B8" stroke-width="2" d="M5 34h4v-2h4v3h5v-2h6"/>
  <g class="pen-barrel">
    <path fill="#3B2316" d="M6 31v-7L26 4h4l4 4v4L14 32H6z"/>
    <path fill="#2E86B8" d="M12 22 28 6l4 4-16 16z"/>
    <path fill="#9FE0FF" d="M12 22 28 6l1 1-16 16z"/>
    <path fill="#FFC83D" d="M8 29l2-6 4 4zM23 11l2-2 5 5-2 2z"/>
  </g>
  <g class="pen-cap"><path fill="#3B2316" d="M1 5h9v17H1z"/><path fill="#5BC0EB" d="M3 7h5v13H3z"/><path fill="#FFF8E8" d="M4 8h1v8H4z"/><path fill="#FFC83D" d="M2 18h7v2H2z"/></g>
</svg>`;

const W = 160, H = 100;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fast = () => mix.reduced;
const dur = ms => (fast() ? 1 : ms);
const PART = { vapor: ['#FFFFFF', -1, 0], rain: ['#5BC0EB', 1, 0], spark: ['#FFE07A', 0, 0], dots: ['#8A63D2', 0, 0], bubbles: ['#9FE0FF', -1, 0], wind: ['#DDEEFF', 0, 1], heat: ['#F28C28', -1, 0], husk: ['#B07A45', 1, 0], drip: ['#3E8EDE', 1, 0], settle: ['#6B4423', 1, 0], pull: ['#E5484D', 0, 0] };

// Cinematic classes (reference principles: a full-bleed world, a camera that holds still and repositions in short eased
// moves to keep the action in frame, drifting ambient life and soft light). Ambient life and light by backdrop:
const AMB = { sky: 'pollen', farm: 'pollen', forest: 'pollen', pond: 'pollen', desert: 'sand', class: 'dust', lab: 'dust', kitchen: 'dust', night: 'fireflies', space: 'twinkle' };
const LIGHT = { pollen: 'sun', sand: 'sun', dust: 'shaft', fireflies: 'night', twinkle: 'night' };
const ZOOM = 2.4, MIN_W = 64, MIN_H = 40;     // the camera never comes closer than a 64 × 40 window of the board

export class Scene {
  constructor(host, story, { camera = false } = {}) {
    story = scaleStory(story);
    this.story = story; this.host = host; this.actors = {}; this.alive = true; this.loops = []; this.camera = camera;
    host.innerHTML = '';
    this.stage = document.createElement('div'); this.stage.className = `stage bg-${story.bg || 'sky'}` + (camera ? ' cinema' : '');
    this.stage.innerHTML = '<i class="st-deco"></i><div class="st-world"><svg class="st-svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet"></svg></div><div class="st-cap" aria-live="polite"></div>';
    this.world = this.stage.querySelector('.st-world');
    if (camera) {
      const kind = AMB[story.bg || 'sky'] || 'pollen', amb = document.createElement('div'), light = document.createElement('i');
      amb.className = `st-amb amb-${kind}`; amb.setAttribute('aria-hidden', 'true'); light.className = `st-light light-${LIGHT[kind]}`;
      // fixed per scene so every replay looks the same: positions, drift and timing come from a small seeded sequence
      let seed = [...(story.bg || 'sky')].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) >>> 0; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      amb.innerHTML = Array.from({ length: kind === 'twinkle' ? 16 : 12 }, () => `<i style="left:${(rnd() * 96).toFixed(1)}%;top:${(rnd() * 90).toFixed(1)}%;--dx:${((rnd() - .3) * 70).toFixed(0)}px;--dy:${(kind === 'dust' ? (rnd() - .5) * 40 : -20 - rnd() * 50).toFixed(0)}px;--t:${(6 + rnd() * 7).toFixed(1)}s;--d:${(-rnd() * 10).toFixed(1)}s"></i>`).join('');
      this.stage.append(light, amb);
    }
    // pixel backdrop on the 160×100 board; letterbox bands continue its top and bottom rows
    const bg = story.bg || 'sky', edge = valleyEdges(bg);
    this.bg = document.createElement('img'); this.bg.className = 'st-bg'; this.bg.alt = ''; this.bg.src = backdropURL(bg);
    // the backdrop's own moving parts (clouds, water glints, stars) sit on layers just above it
    this.layers = [...backdropLayers(bg), weatherLayer(bg)].map(({ kind, frames }) => {
      const l = document.createElement('div'); l.className = `st-layer st-${kind}`; l.setAttribute('aria-hidden', 'true');
      l.innerHTML = kind === 'clouds' ? `<div class="ly-strip"><img alt="" src="${frames[0]}"><img alt="" src="${frames[0]}"></div>` : frames.map(f => `<img alt="" src="${f}">`).join('');
      return l;
    });
    this.bgName = bg;
    this.world.prepend(this.bg, ...this.layers); this.stage.style.background = `linear-gradient(${edge.top} 50%, ${edge.bottom} 50%)`;
    this.stage.classList.add('st-in');                                    // the scene opens with an iris
    host.append(this.stage);
    this.svg = this.stage.querySelector('.st-svg'); this.cap = this.stage.querySelector('.st-cap');
    const entering = new Set(story.beats.filter(b => b[1] === 'in').map(b => b[2]));
    for (const [id, a] of Object.entries(story.cast)) this.add(id, a, !entering.has(id));
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(this.stage);
    const steps = [...new Set(story.beats.map(b => b[0]))];
    if (camera) { this.stage.classList.add('cam-cut'); this.frame(this.targets(steps[0] ?? 0)); requestAnimationFrame(() => requestAnimationFrame(() => this.stage.classList.remove('cam-cut'))); }
  }
  // Where the action of a step will be: the actors visible after it (moves and scaling included), particle bursts,
  // arrows and orbits, each as a point with a half-size on the board.
  targets(step) {
    const pts = new Map(Object.entries(this.actors).filter(([, a]) => !a.el.classList.contains('hidden')).map(([id, a]) => [id, [{ x: a.x, y: a.y, r: 6 * a.scale }]]));
    for (const [, op, id, ...r] of this.story.beats.filter(b => b[0] === step)) {
      const a = this.actors[id];
      if ((op === 'in' || op === 'tap') && a) pts.set(id, [{ x: a.x, y: a.y, r: 6 * a.scale }]);
      else if (op === 'move' && a) pts.set(id, [...(pts.get(id) || []), { x: r[0], y: r[1], r: 6 * a.scale }]);
      else if (op === 'scale' && a) pts.set(id, [{ x: a.x, y: a.y, r: 6 * r[0] }]);
      else if (op === 'orbit' && a) pts.set(id, [{ x: r[0], y: r[1], r: r[2] + 6 * a.scale }]);
      else if (op === 'emit') pts.set('emit' + r[0] + r[1], [{ x: r[0], y: r[1], r: 10 }]);
      else if (op === 'arrow') pts.set('arrow' + id + r[0], [{ x: id, y: r[0], r: 4 }, { x: r[1], y: r[2], r: 4 }]);
    }
    return [...pts.values()].flat();
  }
  // The camera frames the points: as close as it can (up to ZOOM), centred on them, never showing past the board's
  // sides where the board is wider than the stage. It holds still between steps and moves in one short eased move.
  frame(points) {
    if (!this.camera) return;
    this.lastFrame = points;
    const W0 = this.stage.clientWidth, H0 = this.stage.clientHeight, u = this.unit; if (!W0 || !H0 || !u) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of points) { x0 = Math.min(x0, p.x - p.r); x1 = Math.max(x1, p.x + p.r); y0 = Math.min(y0, p.y - p.r - 4); y1 = Math.max(y1, p.y + p.r + 8); }
    if (!points.length) { x0 = 0; x1 = W; y0 = 0; y1 = H; }
    const grow = (a, b, min, lo, hi) => { const m = Math.max(min, b - a), c = Math.min(hi - m / 2, Math.max(lo + m / 2, (a + b) / 2)); return m >= hi - lo ? [lo, hi] : [c - m / 2, c + m / 2]; };
    [x0, x1] = grow(x0, x1, MIN_W, 0, W); [y0, y1] = grow(y0, y1, MIN_H, 0, H);
    // the action is framed inside the safe area: clear of the idea tag at the top and the caption at the bottom
    const cs = getComputedStyle(this.stage), sT = parseFloat(cs.getPropertyValue('--safe-top')) || 0, sB = parseFloat(cs.getPropertyValue('--safe-bottom')) || 0;
    const Hs = Math.max(H0 * .4, H0 - sT - sB);
    const s = Math.max(1, Math.min(ZOOM, W0 / ((x1 - x0) * u), Hs / ((y1 - y0) * u)));
    const cx = this.ox + (x0 + x1) / 2 * u, cy = this.oy + (y0 + y1) / 2 * u;
    const L = this.ox * s, R = (this.ox + W * u) * s, T = this.oy * s, Bt = (this.oy + H * u) * s;
    // a board bigger than the stage always covers it; a smaller one always stays inside it
    const fit = (v, a, b) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v));
    const tx = fit(W0 / 2 - cx * s, W0 - R, -L), ty = fit(sT + Hs / 2 - cy * s, H0 - Bt, -T);
    this.cam = { s, tx, ty };
    this.world.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
    this.stage.style.setProperty('--cam', s.toFixed(3));
  }
  // The story is drawn on a 160×100 board, scaled to fit the stage and centred (letterboxed) when the stage is taller.
  get unit() { return Math.min(this.stage.clientWidth / W, (this.stage.clientHeight || this.stage.clientWidth * H / W) / H); }
  get ox() { return (this.stage.clientWidth - W * this.unit) / 2; }
  get oy() { return ((this.stage.clientHeight || this.stage.clientWidth * H / W) - H * this.unit) / 2; }
  // Every actor idles on its own wrapper (story moves transform .actor and .a-body, so the two never fight).
  // How it idles comes from what it is and where it is (env.js): plants sway in the wind outdoors, fish swim,
  // frogs hop, things on a bench rest still. A per-actor offset keeps several actors from moving in step.
  art(name, size, id = '') {
    const bee = name.startsWith('bee:'), n = bee || hasArt(name) ? name : 'star', off = [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997 * 3;
    const picture = n === 'egg' && this.bgName === 'pond'
      ? (Object.values(this.story.cast).some(a => a[0] === 'mosquito') ? 'raft' : 'spawn') : n;
    const inner = bee ? beeSVG(name.slice(4), { mouth: false }) : artHTML(picture, size, { delay: off });
    return `<span class="idle">${inner}</span>`;
  }
  add(id, [art, x, y, scale = 3, flip = 0], visible) {
    const el = document.createElement('div'); el.className = 'actor' + (visible ? '' : ' hidden'); el.dataset.id = id;
    el.innerHTML = `<i class="a-shadow" hidden></i><i class="a-line" hidden></i><div class="a-body">${this.art(art, 48, id)}</div><i class="a-ripple" hidden></i>`;
    this.world.append(el);
    this.actors[id] = { el, art, x, y, scale, flip, rot: 0 };
    this.place(id);
  }
  // where the actor is decides its shadow, the water over it, the line it hangs on and how it moves
  where(id) {
    const a = this.actors[id], others = Object.entries(this.actors).filter(([k]) => k !== id).map(([, o]) => o);
    const P = situate(this.bgName, a.art, a.x, a.y, a.scale, others), el = a.el, top = a.y - 6 * a.scale, box = 12 * a.scale;
    a.env = P; el.dataset.env = P.env; el.dataset.behaviour = P.behaviour; el.dataset.kind = P.kind; el.dataset.facing = P.facing;
    const off = [...el.dataset.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) / 997 * 3;
    // wind sweeps across the board, so swaying plants lean in a wave from left to right
    el.style.setProperty('--d', (P.behaviour === 'sway' ? -(3 - a.x / 160 * 1.4) : -off).toFixed(2) + 's');
    const pct = v => ((v - top) / box * 100).toFixed(1) + '%';
    const sh = el.querySelector('.a-shadow'), line = el.querySelector('.a-line'), rip = el.querySelector('.a-ripple'), body = el.querySelector('.a-body');
    sh.hidden = P.shadowY == null; if (!sh.hidden) sh.style.top = pct(P.shadowY);
    line.hidden = P.lineY == null; if (!line.hidden) line.style.top = pct(P.lineY);
    rip.hidden = P.env !== 'surface' || P.waterY == null; if (!rip.hidden) rip.style.top = pct(P.waterY);
    // under water the picture is seen through the water; half in, the part below the line is
    const w = P.waterY == null ? null : P.env === 'underwater' ? 'linear-gradient(rgba(0,0,0,.74), rgba(0,0,0,.74))' : `linear-gradient(#000 ${pct(P.waterY)}, rgba(0,0,0,.55) ${pct(P.waterY)})`;
    body.style.webkitMaskImage = body.style.maskImage = w || '';
  }
  place(id) {
    const a = this.actors[id], u = this.unit || 2, s = 12 * a.scale * u;
    Object.assign(a.el.style, { width: s + 'px', height: s + 'px', left: (this.ox + a.x * u - s / 2) + 'px', top: (this.oy + a.y * u - s / 2) + 'px' });
    a.el.querySelector('.a-body').style.transform = `scaleX(${a.flip ? -1 : 1}) rotate(${a.rot}deg)`;
    this.where(id);
  }
  layout() { if (this.lastFrame) { this.stage.classList.add('cam-cut'); requestAnimationFrame(() => this.stage.classList.remove('cam-cut')); } const u = this.unit, b = { left: this.ox + 'px', top: this.oy + 'px', width: W * u + 'px', height: H * u + 'px' }; for (const l of [this.bg, ...this.layers]) Object.assign(l.style, b); if (this.lastFrame) this.frame(this.lastFrame); for (const id in this.actors) this.place(id); this.declutter(); }
  // how each kind of thing arrives: plants grow up out of the ground, things are set down with a little bounce,
  // fliers fly in, swimmers swim in, lights and sky things fade up
  entrance(id) {
    const a = this.actors[id], P = a.env, u = this.unit, side = a.x < 80 ? -1 : 1;
    switch (P.kind === 'object' || P.kind === 'cloth' ? (P.env === 'air' || P.env === 'wall' || P.env === 'space' ? 'appear' : 'drop') : P.kind) {
      case 'plant': return [{ transform: 'scaleY(0)', transformOrigin: '50% 92%' }, { transform: 'scaleY(1.08)', transformOrigin: '50% 92%', offset: .75 }, { transform: 'scaleY(1)', transformOrigin: '50% 92%' }];
      case 'flyer': case 'kite': return [{ transform: `translate(${side * 40 * u}px,${-14 * u}px)`, opacity: 0 }, { transform: 'translate(0,0)', opacity: 1 }];
      case 'swimmer': return [{ transform: `translateX(${side * 24 * u}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }];
      case 'hopper': case 'crawler': case 'walker': return [{ transform: `translateX(${side * 16 * u}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }];
      case 'drop': return [{ transform: `translateY(${-18 * u}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .6 }, { transform: `translateY(${-2.5 * u}px)`, offset: .8 }, { transform: 'translateY(0)', opacity: 1 }];
      default: return [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }];
    }
  }
  anim(el, frames, ms, opts = {}) { if (fast()) { const last = frames[frames.length - 1]; Object.assign(el.style, last); return sleep(1); } return el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards', ...opts }).finished.catch(() => { }); }
  async move(id, x, y, ms = 700) {
    const a = this.actors[id]; if (!a) return;
    const u = this.unit, dx = (x - a.x) * u, dy = (y - a.y) * u;
    if (dx && ['bird','fish','tadpole'].includes(a.art)) { a.flip = Number((dx < 0) === (a.art === 'bird')); this.place(id); }
    await this.anim(a.el, travel(a.art,dx,dy,u), dur(ms), { easing: 'ease-in-out' });
    a.x = x; a.y = y; a.el.getAnimations().forEach(an => an.cancel()); a.el.style.transform = ''; this.place(id);   // reduced motion sets the end frame inline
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
      this.world.append(p);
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
      case 'in': el.classList.remove('hidden'); sfx('pop'); await this.anim(el, this.entrance(a[0]), dur(520), { easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'none' }); return;
      case 'out': await this.anim(el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], dur(320)); el.classList.add('hidden'); el.getAnimations().forEach(x => x.cancel()); return;
      case 'move': return this.move(a[0], a[1], a[2], a[3] || 700);
      case 'scale': { const s = a[1]; await this.anim(body, [{ transform: `scale(1)` }, { transform: `scale(${s / A.scale})` }], dur(a[2] || 500)); A.scale = s; body.getAnimations().forEach(x => x.cancel()); this.place(a[0]); return; }
      case 'spin': return this.anim(body, [{ transform: `rotate(0deg)` }, { transform: `rotate(${a[1]}deg)` }], dur(a[2] || 900), { easing: 'ease-in-out', fill: 'none' });
      case 'label': this.tag(a[0], a[1], 'a-label'); return sleep(dur(250));
      case 'say': this.tag(a[0], a[1], 'a-say'); sfx('chirp'); return sleep(dur(500));
      case 'glow': el.classList.add('glow'); sfx('sparkle'); return sleep(dur(300));
      case 'shake': haptic('light'); return this.anim(body, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8%)' }, { transform: 'translateX(8%)' }, { transform: 'translateX(-5%)' }, { transform: 'translateX(0)' }], dur(420), { fill: 'none' });
      case 'swap': body.innerHTML = this.art(a[1], 48, a[0]); A.art = a[1]; this.where(a[0]); return this.anim(body, [{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], dur(300), { fill: 'none' });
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
      case 'grow': {
        const stages=a[1],each=(a[2]||1500)/stages.length;
        const base=this.bgName==='farm'?84:A.y+5*A.scale;
        const original=this.bgName==='farm'?3:A.scale;
        for(const art of stages){
          if(!this.alive)return;
          const pose=growthPose(this.bgName,art,original,base);
          Object.assign(A,pose,{art});
          body.innerHTML=this.art(art,48,a[0]);
          this.place(a[0]);
          body.style.transformOrigin='50% 92%';
          await this.anim(body,[{transform:'scale(.82,.45)'},{transform:'scale(1)'}],dur(Math.min(620,each)),{fill:'none',easing:'ease-out'});
          body.style.transformOrigin='';
        }
        return;
      }
      case 'level': { let g = el.querySelector('.a-level'); if (!g) { g = document.createElement('i'); g.className = 'a-level'; g.innerHTML = '<b></b>'; el.append(g); } g.firstChild.style.height = Math.round(a[1] * 100) + '%'; return sleep(dur(500)); }
      case 'tap': return this.waitTap(a[0], a[1]);
      case 'tint': {        // the thing itself changes colour: a wash of the colour over its own pixels
        const fid = 'tn' + a[1].replace(/\W/g, '');
        if (!this.svg.querySelector('#' + fid)) this.svg.insertAdjacentHTML('afterbegin', `<defs><filter id="${fid}" color-interpolation-filters="sRGB"><feFlood flood-color="${esc(a[1])}" flood-opacity=".6"/><feComposite in2="SourceAlpha" operator="in" result="t"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/></feMerge></filter></defs>`);
        body.style.filter = `url(#${fid})`; el.classList.add('tinted'); return sleep(dur(200));
      }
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
    A.el.tabIndex = 0;
    A.el.setAttribute('role', 'button');
    A.el.setAttribute('aria-label', text);
    return new Promise(res => {
      const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      const go = () => {
        clearTimeout(t);
        this.endTap = null;
        A.el.classList.remove('tapme');
        this.cap.classList.remove('ask', 'on');
        for (const attr of ['tabindex', 'role', 'aria-label']) A.el.removeAttribute(attr);
        A.el.removeEventListener('click', go);
        A.el.removeEventListener('keydown', key);
        if (this.alive) {
          sfx('pop');
          this.particles('spark', A.x, A.y, 8);
          if (A.art === 'pen') A.el.querySelector('.a-body').innerHTML = openPen;
        }
        res();
      };
      const t = setTimeout(go, 8000);
      this.endTap = go;
      A.el.addEventListener('click', go);
      A.el.addEventListener('keydown', key);
    });
  }
  async playStep(i) {
    const beats = this.story.beats.filter(b => b[0] === i); if (!beats.length) return;
    if (this.camera) { this.frame(this.targets(i)); await sleep(dur(350)); }   // the camera starts first, the action follows
    for (const b of beats) { if (!this.alive) return; await this.beat(b); }
  }
  async playAll() { const steps = [...new Set(this.story.beats.map(b => b[0]))]; for (const s of steps) { await this.playStep(s); await sleep(dur(700)); } }
  destroy() { this.alive = false; this.endTap?.(); this.ro.disconnect(); this.loops.forEach(l => l.cancel()); this.host.innerHTML = ''; }
}
