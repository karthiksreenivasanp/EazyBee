// Moving life on the story backdrops: drifting clouds and passing birds in the open air, twinkling stars at night
// and in space, ripples and bubbles on the pond, dust motes indoors. Positions are in % of the 160×100 board;
// skin.css animates everything with transform and opacity only (cheap to draw), and reduced motion stops it.
import { Pix, toSVG } from './gba.js';
import { HORIZON } from './tiles.js';

const art = new Map();
function wisp() {                                    // a small soft cloud, 18×7 board pixels
  if (!art.has('wisp')) {
    const p = new Pix(18, 7);
    for (const [cx, cy, r] of [[5, 4, 3], [10, 3, 3.4], [14, 4.4, 2.6]]) for (let y = 0; y < 7; y++) for (let x = 0; x < 18; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d <= r) p.set(x, y, y > 4 ? '#DDEBF6' : '#FFFFFF'); }
    art.set('wisp', toSVG(p.cells, '100%').replace('width="100%" height="100%"', 'width="100%" height="100%" preserveAspectRatio="none"'));
  }
  return art.get('wisp');
}
function bird(up) {                                   // a distant bird, 7×3 board pixels, two wing frames
  const k = 'bird' + up;
  if (!art.has(k)) {
    const p = new Pix(7, 3), c = '#3B3A4A';
    (up ? [[0, 0], [1, 1], [2, 2], [3, 1], [4, 2], [5, 1], [6, 0]] : [[0, 1], [1, 1], [2, 2], [3, 2], [4, 2], [5, 1], [6, 1]]).forEach(([x, y]) => p.set(x, y, c));
    art.set(k, toSVG(p.cells, '100%').replace('width="100%" height="100%"', 'width="100%" height="100%" preserveAspectRatio="none"'));
  }
  return art.get(k);
}
const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };   // stable "random"
const box = (x, y, w, h) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%;--x:${Math.round(130 / w * 100)}%`;   // --x: a full crossing

export function ambientHTML(bg) {
  const sky = HORIZON[bg] ?? 100, out = [];
  if (['sky', 'farm', 'desert', 'forest'].includes(bg)) {
    for (let i = 0; i < 2; i++) out.push(`<i class="amb-cloud" style="${box(-12, 6 + i * 14, 11.25, 7)};--t:${48 + i * 22}s;--d:${-rnd(i, 1) * 40}s">${wisp()}</i>`);
    out.push(`<i class="amb-bird" style="${box(-6, 12, 4.4, 3)};--t:16s;--d:-3s"><span class="hd-anim hd-buzz">${bird(false)}${bird(true)}</span></i>`);
    out.push(`<i class="amb-bird" style="${box(-6, 20, 3.5, 2.4)};--t:21s;--d:-12s"><span class="hd-anim hd-buzz">${bird(false)}${bird(true)}</span></i>`);
  }
  if (bg === 'night' || bg === 'space') for (let i = 0; i < 14; i++) out.push(`<i class="amb-star" style="${box(rnd(i, 2) * 98, rnd(i, 3) * (bg === 'night' ? sky * 0.8 : 96), 0.7, 1.1)};--t:${1.6 + rnd(i, 4) * 2.4}s;--d:${-rnd(i, 5) * 3}s"></i>`);
  if (bg === 'pond') {
    for (let i = 0; i < 5; i++) out.push(`<i class="amb-ripple" style="${box(8 + rnd(i, 6) * 80, sky + 8 + rnd(i, 7) * (90 - sky - 8), 6 + rnd(i, 8) * 5, 0.9)};--t:${2.6 + rnd(i, 9) * 2}s;--d:${-rnd(i, 10) * 3}s"></i>`);
    for (let i = 0; i < 3; i++) out.push(`<i class="amb-bubble" style="${box(15 + rnd(i, 11) * 70, 92, 1.2, 1.9)};--t:${3.5 + rnd(i, 12) * 2}s;--d:${-rnd(i, 13) * 4}s"></i>`);
  }
  if (['lab', 'kitchen', 'class'].includes(bg)) for (let i = 0; i < 5; i++) out.push(`<i class="amb-mote" style="${box(10 + rnd(i, 14) * 80, 20 + rnd(i, 15) * 50, 0.7, 1.1)};--t:${7 + rnd(i, 16) * 5}s;--d:${-rnd(i, 17) * 8}s"></i>`);
  return out.join('');
}
