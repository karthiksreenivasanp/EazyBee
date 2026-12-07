// Detailed 32×32 lesson art — the source drawings. `npm run art` turns them into public/hd-data.js, which the
// app ships (this file is not loaded at runtime). Original sprites drawn in code: light from the top left, 5-tone hue-shifted
// ramps, a two-tone outline (darker on the shadow side), at most 16 colours each, and the same footprint as
// the 12×12 sprite they replace so every story keeps its layout. Animated sprites list extra frames.
import { Pix, lighten, darken } from '../public/gba.js';

const N = 32;
const LIGHT = (() => { const v = [-0.55, -0.65, 0.53], n = Math.hypot(...v); return v.map(x => x / n); })();
// Hue-shifted 5-tone ramp with even steps: lights drift toward warm yellow, shadows toward cool blue-violet.
const hsl = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const hex = (h, s, l) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, k = Math.floor(((h % 360) + 360) % 360 / 60);
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k]; return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(1, v + m)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); };
const toward = (h, t, k) => { const d = ((t - h + 540) % 360) - 180; return h + d * k; };
const shift = (b, dl, hueTo, hk, ds) => { const [h, s, l] = hsl(b); return hex(toward(h, hueTo, hk), Math.max(0, Math.min(1, s * ds)), Math.max(0, Math.min(0.96, l + dl))); };
export const ramp5 = b => { const l = hsl(b)[2]; return [shift(b, (0.93 - l) * 0.62, 55, 0.22, 0.82), shift(b, (0.93 - l) * 0.3, 55, 0.11, 0.92), b, shift(b, -l * 0.2, 240, 0.08, 1.02), shift(b, -l * 0.42, 260, 0.16, 0.98)]; };
const band = l => l > 0.9 ? 0 : l > 0.66 ? 1 : l > 0.22 ? 2 : l > -0.18 ? 3 : 4;
const fresh = () => new Pix(N, N);
const frac = v => v - Math.floor(v);

// ---------- drawing primitives ----------
// Sphere-lit ellipse (optionally rotated). `bias` brightens or darkens the whole shape.
export function ell(p, cx, cy, rx, ry, R, { rot = 0, bias = 0, keep = null, rim = 0 } = {}) {
  const c = Math.cos(rot), s = Math.sin(rot), M = Math.max(rx, ry) + 1;
  for (let y = Math.floor(cy - M); y <= cy + M; y++) for (let x = Math.floor(cx - M); x <= cx + M; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, q = u * u + v * v;
    if (q > 1 || (keep && !keep(x, y))) continue;
    const nz = Math.sqrt(1 - q), nx = u * c - v * s, ny = u * s + v * c;
    const t = band(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] + bias);
    p.set(x, y, rim && q > 1 - rim && nx + ny > -0.2 ? R[4] : R[t]);   // rim: a dark seam on the shadow edge separates overlapping parts
  }
}
// Filled polygon; `col(x, y)` picks each pixel's colour.
export function poly(p, pts, col) {
  const ys = pts.map(q => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const yc = y + 0.5, xs = [];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i] - 0.5); x <= Math.floor(xs[i + 1] - 0.5); x++) p.set(x, y, typeof col === 'function' ? col(x, y) : col);
  }
}
// Line of width w (1 or 2) from (x0,y0) to (x1,y1).
export function seg(p, x0, y0, x1, y1, col, w = 1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    if (w === 1) p.set(Math.floor(x), Math.floor(y), col); else for (let j = 0; j < w; j++) for (let k = 0; k < w; k++) p.set(Math.floor(x - w / 2 + 0.5) + j, Math.floor(y - w / 2 + 0.5) + k, col);
  }
}
// A curved stroke through points (quadratic smoothing), width w, with the left/top pixel lit.
export function stem(p, pts, R, w = 2) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
    for (let j = 0; j <= n; j++) {
      const x = x0 + (x1 - x0) * j / n, y = y0 + (y1 - y0) * j / n, bx = Math.floor(x - w / 2 + 0.5);
      for (let k = 0; k < w; k++) p.set(bx + k, Math.floor(y), R[w === 1 ? 2 : k === 0 ? 1 : k === w - 1 ? 3 : 2]);
    }
  }
}
// Leaf blade from base to tip. prof(t) is the half-width profile along the blade (t = 0 at the base).
// Folded along the midrib: the half facing the light is brighter. Veins are drawn as continuous lines clipped to
// the blade: 'mid' (midrib + side veins), 'net' (side veins joined into a network) or 'par' (parallel lines).
export function blade(p, [bx, by], [tx, ty], W, R, { veins = 'mid', vein = null, prof = t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75), n = null } = {}) {
  const ax = tx - bx, ay = ty - by, len = Math.hypot(ax, ay);
  n ??= Math.max(0, Math.round(len / 7));
  const ux = ax / len, uy = ay / len, nx = -uy, ny = ux;
  const side = (nx * -1 + ny * -1) >= 0 ? 1 : -1;               // which half (b > 0 or b < 0) faces the top-left light
  const V = vein || lighten(R[1]), mask = new Set();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - bx, dy = y + 0.5 - by, a = dx * ux + dy * uy, b = dx * nx + dy * ny, t = a / len;
    if (t < 0 || t > 1) continue;
    const w = W * prof(t); if (Math.abs(b) > w || w < 0.5) continue;
    const across = b / w, lit = 0.42 + 0.4 * across * side - 0.22 * Math.abs(across) - 0.14 * t;
    p.set(x, y, R[Math.max(1, band(lit))]); mask.add(y * N + x);
  }
  const at = (t, off) => { const w = W * prof(t); return [bx + ux * len * t + nx * off * w, by + uy * len * t + ny * off * w]; };
  const line = (pts, col) => { for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], k = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
    for (let j = 0; j <= k; j++) { const x = Math.floor(x0 + (x1 - x0) * j / k), y = Math.floor(y0 + (y1 - y0) * j / k); if (mask.has(y * N + x)) p.set(x, y, col); } } };
  const sideCol = off => off * side > 0 ? V : R[1];
  if (veins === 'par') { for (const off of [-0.55, 0, 0.55]) line(Array.from({ length: 13 }, (_, i) => at(0.04 + i * 0.075, off)), off === 0 ? V : sideCol(off)); return mask; }
  line([at(0, 0), at(0.93, 0)], V);                                      // midrib
  const ribs = [];
  for (let k = 1; k <= n; k++) { const t0 = k / (n + 1) * 0.85; for (const d of [-1, 1]) { const r = [at(t0, 0), at(Math.min(0.97, t0 + 0.16), d * 0.55), at(Math.min(0.99, t0 + 0.24), d * 0.9)]; ribs.push([k, d, r]); line(r, sideCol(d)); } }
  if (veins === 'net') for (const [k, d, r] of ribs) { const nxt = ribs.find(q => q[0] === k + 1 && q[1] === d); if (nxt) { line([r[1], nxt[2][1]], sideCol(d)); line([r[2], nxt[2][2]], R[2]); } }   // cross-veins close the net
  return mask;
}
// Two-tone outline: every empty pixel beside the shape is ink; the shadow side (right and bottom) gets the darker ink.
// rules: [[colours that belong to a material], lit ink, dark ink]; the first rule that owns the neighbour wins.
export function outline(p, rules, fallback = ['#5A3418', '#2E1A0C']) {
  const pick = c => (rules.find(r => r[0].includes(c)) || [null, ...fallback]);
  const edge = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!p.get(x, y)) {
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [a, b, p.get(x + a, y + b)]).filter(q => q[2]);
    if (!n.length) continue;
    const shadow = n.some(([a, b]) => a < 0 || b < 0), r = pick(n[0][2]);
    edge.push([x, y, shadow ? r[2] : r[1]]);
  }
  for (const [x, y, c] of edge) p.set(x, y, c);
}
const ink = (R, d = 0) => [darken(darken(R[3 + d] || R[4])), darken(darken(darken(R[4])))];
// warm materials: darken toward a neutral brown instead, so outlines do not turn crimson
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
const inkW = R => [mixHex(R[4], '#2A1A12', 0.55), mixHex(R[4], '#120A06', 0.75)];

// ---------- materials ----------
const LEAF = ramp5('#4FB04A'), LEAF2 = ramp5('#3E9A48'), BARK = ramp5('#9A6434'), SOIL = ramp5('#8C5A32');
const GOLD = ramp5('#DDA944'), STRAW = ramp5('#C9A45A'), ROOT = ramp5('#D9B27A'), PINK = ramp5('#F38DB6'), SUN = ramp5('#F6C43A');
const POT = ramp5('#C96A3A'), CACT = ramp5('#4AA86A'), SEED = ramp5('#94562C'), GRASS = ramp5('#62B84C');
const LEAF_INK = ink(LEAF), BARK_INK = ink(BARK), SOIL_INK = ink(SOIL);
const veined = R => [...R, lighten(R[1])];   // a material plus the pale vein colour blade() draws on it

// soil patch: a low mound with a few pebbles; bottom row of fill at y = 30
function soil(p, x0, x1, top = 28) {
  const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2;
  for (let y = top; y <= 30; y++) for (let x = Math.floor(x0); x < x1; x++) {
    const e = Math.abs(x + 0.5 - cx) / hw, yy = top + Math.round(e * e * 1.6);
    if (y >= yy) p.set(x, y, SOIL[y === yy ? 1 : y === 30 ? 3 : 2]);
  }
  for (const [x, y] of [[cx - hw * 0.5, 29], [cx + hw * 0.35, 30]]) { p.set(Math.floor(x), y, SOIL[0]); p.set(Math.floor(x) + 1, y, SOIL[1]); }
}
// grass tufts along a base line (blades 1 px wide, 2–4 px tall), used under trees
function tufts(p, x0, x1, base = 30) {
  for (let x = x0; x <= x1; x++) {
    const h = 1 + ((x * 7) % 5 === 0 ? 3 : (x * 3) % 4 === 0 ? 2 : 1);
    for (let y = base - h; y <= base; y++) p.set(x, y, LEAF[y === base - h ? 1 : y === base ? 3 : 2]);
  }
}

// ---------- plants ----------
function seed() {
  const p = fresh();
  stem(p, [[17, 13], [17, 9], [18, 6]], LEAF, 2);                        // the shoot breaking out of the coat
  blade(p, [18, 6], [22.5, 3], 2.2, LEAF, { prof: t => Math.sin(Math.PI * t), n: 0 });
  blade(p, [18, 6], [13.5, 3.5], 1.9, LEAF, { prof: t => Math.sin(Math.PI * t), n: 0 });
  // a bean: an oval with a shallow dent on the right where the hilum sits
  ell(p, 17, 20.5, 8.4, 9, SEED, { rot: -0.3, keep: (x, y) => Math.hypot(x + 0.5 - 27.5, y + 0.5 - 19) > 4.2 });
  for (const [x, y] of [[22, 16], [22, 17], [23, 18], [23, 19], [23, 20], [22, 21]]) p.set(x, y, '#F2E2C4');   // hilum: the pale scar where it hung in the pod
  for (const [x, y] of [[21, 17], [21, 18], [22, 19], [22, 20]]) p.set(x, y, SEED[4]);
  outline(p, [[veined(LEAF), ...LEAF_INK]], ink(SEED));
  return p;
}
function sprout() {
  const p = fresh();
  soil(p, 6, 26, 27);
  stem(p, [[16, 28], [16, 22], [15.5, 17]], LEAF, 2);
  blade(p, [15, 17], [4, 12.5], 4.2, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.8) });
  blade(p, [17, 17], [28, 12.5], 4.2, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.8) });
  outline(p, [[veined(LEAF), ...LEAF_INK], [SOIL, ...SOIL_INK]]);
  return p;
}
function canopy(p, clumps, R, { holes = [] } = {}) {
  const z = Array.from({ length: N }, () => Array(N).fill(-9));
  for (const [cx, cy, rx, ry] of clumps) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v; if (q > 1) continue;
    const nz = Math.sqrt(1 - q), l = u * LIGHT[0] + v * LIGHT[1] + nz * LIGHT[2], zz = nz * Math.min(rx, ry) + (cy > 12 ? 0.6 : 0);
    if (zz <= z[y][x]) continue;
    z[y][x] = zz; let t = band(l);
    if (t >= 1 && t <= 3 && (x + 3 * y) % 9 === 0) t--;                  // leaf clusters: short lighter dashes
    p.set(x, y, R[t]); if (t >= 1 && t <= 3 && (x + 3 * y) % 9 === 0) p.set(x + 1, y, R[t]);
  }
  for (let y = 1; y < N - 1; y++) for (let x = 0; x < N; x++) if (z[y][x] > -9 && z[y - 1][x] > -9 && z[y - 1][x] - z[y][x] > 1.4) { p.set(x, y, R[4]); p.set(x + 1, y, R[4]); }  // where a clump tucks under another
  for (const [x, y] of holes) { p.set(x, y, R[4]); p.set(x + 1, y, R[4]); p.set(x, y + 1, R[4]); }
}
function tree() {
  const p = fresh();
  tufts(p, 6, 26, 30);
  // trunk: lit on the left, two bark grooves, flared roots
  for (let y = 15; y <= 29; y++) {
    const fl = y > 26 ? (y - 26) * 1.2 : 0, x0 = Math.round(13 - fl), x1 = Math.round(19 + fl);
    for (let x = x0; x <= x1; x++) { const t = (x - x0) / Math.max(1, x1 - x0); p.set(x, y, BARK[t < 0.2 ? 1 : t < 0.6 ? 2 : t < 0.85 ? 3 : 4]); }
  }
  for (let y = 18; y <= 27; y++) { if (y % 5 !== 0) p.set(15 + (y % 3 === 0 ? 1 : 0), y, BARK[4]); if (y % 4 !== 1) p.set(17, y, BARK[3]); }
  seg(p, 15, 16, 11, 12, BARK[2], 2); seg(p, 18, 16, 22, 11, BARK[3], 2);   // branches into the crown
  canopy(p, [[16, 10, 9, 7.5], [8, 13, 6.8, 5.6], [24.3, 13, 6, 5.6], [10, 6, 6.5, 4.8], [22, 6, 6.5, 4.8], [16, 5.2, 6, 4.2], [16, 15, 7.5, 4.5]], LEAF, { holes: [[12, 16], [21, 15]] });
  outline(p, [[veined(LEAF), ...LEAF_INK], [BARK, ...BARK_INK]]);
  return p;
}
function leafNet() {
  const p = fresh();
  stem(p, [[12, 25], [10, 28], [8, 30]], BARK, 2);
  blade(p, [12, 26], [19.5, 1], 11.5, LEAF, { veins: 'net', n: 4, prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.7) * (1 - 0.15 * t) });
  outline(p, [[veined(LEAF), ...LEAF_INK], [BARK, ...BARK_INK]]);
  return p;
}
function leafPar() {
  const p = fresh();
  blade(p, [16, 30.5], [16.5, 0.5], 6.6, LEAF2, { veins: 'par', prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.7) * (1 - 0.25 * t) });
  outline(p, [[veined(LEAF2), ...ink(LEAF2)]]);
  return p;
}
function shrub() {
  const p = fresh();
  soil(p, 8, 24, 28);
  for (const [tx, ty] of [[9, 20], [13, 19], [19, 19], [23, 20], [16, 18]]) stem(p, [[16, 28], [(16 + tx) / 2, 24], [tx, ty]], BARK, 1);
  canopy(p, [[16, 11, 10, 7], [7, 14, 6, 5.5], [25, 14, 6, 5.5], [11, 7, 6.5, 4.2], [21, 7, 6.5, 4.2], [16, 16, 9, 4.2]], LEAF2, { holes: [[10, 17], [20, 17], [15, 18]] });
  outline(p, [[veined(LEAF2), ...ink(LEAF2)], [BARK, ...BARK_INK], [SOIL, ...SOIL_INK]]);
  return p;
}
function herb() {
  const p = fresh();
  soil(p, 8, 22, 28);
  stem(p, [[14, 28], [14, 18], [15, 8], [16, 5]], LEAF, 1);
  const lf = (b, t, w) => blade(p, b, t, w, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7) });
  lf([16, 6], [20, 2.5], 2.6); lf([15, 6], [12, 2.5], 2.2);
  lf([14.5, 12], [2.5, 9.5], 3.2); lf([15, 13], [29.5, 10], 3.2);
  lf([14, 21], [4, 19.5], 2.8); lf([14.5, 21], [21, 18.5], 2.2);
  outline(p, [[veined(LEAF), ...LEAF_INK], [SOIL, ...SOIL_INK]]);
  return p;
}
function flower() {
  const p = fresh(), C = [SUN[1], SUN[1], SUN[2], SUN[3], SUN[3]];
  tufts(p, 11, 21, 30);
  stem(p, [[16, 29], [16, 22], [16, 17]], LEAF, 2);
  blade(p, [15, 25], [6, 20.5], 3, LEAF, { n: 0, vein: LEAF[1] });
  blade(p, [17, 23], [24, 19.5], 2.4, LEAF, { n: 0, vein: LEAF[1] });
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; ell(p, 16 + Math.cos(a) * 5.6, 10 + Math.sin(a) * 5, 4.3, 3.3, PINK, { rot: a, bias: 0.05, rim: 0.18 }); }
  ell(p, 16, 10, 3.6, 3.4, C, { bias: 0.1 });
  outline(p, [[PINK, '#8E3A5C', '#62203E'], [C, '#8E3A5C', '#62203E'], [veined(LEAF), '#8E3A5C', '#62203E']]);
  return p;
}
function grain() {
  const p = fresh();
  stem(p, [[16.5, 30], [16.5, 24], [16.5, 18]], STRAW, 2);
  blade(p, [16, 27], [9.5, 22], 2, STRAW, { n: 0, vein: STRAW[1] });
  const kernels = [[14.3, 16.5, 0.5], [18.7, 15.2, -0.5], [14.3, 13.2, 0.5], [18.7, 11.9, -0.5], [14.3, 9.9, 0.5], [18.7, 8.6, -0.5], [14.6, 6.6, 0.45], [18.4, 5.4, -0.45], [16.5, 3.2, 0]];
  for (const [x, y, r] of kernels) ell(p, x, y, 2.6, 2, GOLD, { rot: r, rim: 0.3 });
  outline(p, [[GOLD, '#7A4E16', '#523310'], [veined(STRAW), '#7A4E16', '#523310']]);
  for (const [x, y, d] of [[13, 8, -1], [12.5, 11.5, -1], [12.5, 15, -1], [20, 7, 1], [20.5, 10.5, 1], [20.5, 14, 1]]) seg(p, x + d, y - 1, x + d * 4.5, y - 5, GOLD[3]);   // awns
  return p;
}
function millet() {
  const p = fresh();
  stem(p, [[16, 30], [16, 26], [16, 20]], LEAF, 2);
  blade(p, [16, 27], [11, 24], 1.6, LEAF);
  ell(p, 16, 11.5, 4.6, 9, STRAW);
  for (let y = 4; y <= 19; y += 2) for (let x = 13; x <= 19; x += 2) { const xx = x + (y % 4 === 0 ? 1 : 0); if (p.get(xx, y) && p.get(xx, y) !== STRAW[4]) p.set(xx, y, p.get(xx, y) === STRAW[0] || p.get(xx, y) === STRAW[1] ? STRAW[0] : STRAW[1]); }   // grain bumps
  outline(p, [[veined(STRAW), ...ink(STRAW)], [veined(LEAF), ...LEAF_INK]]);
  return p;
}
function stalk() {
  const p = fresh();
  soil(p, 11, 21, 28);
  stem(p, [[15, 28], [15, 3]], LEAF, 3);
  for (const y of [8, 15, 22]) { p.set(14, y, LEAF[4]); p.set(15, y, LEAF[4]); p.set(16, y, LEAF[4]); }   // nodes
  blade(p, [15, 8], [3, 12.5], 2.8, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.8) });
  blade(p, [16, 15], [28.5, 18.5], 2.8, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.8) });
  blade(p, [15, 22], [5, 25.5], 2.4, LEAF, { n: 0, vein: LEAF[1], prof: t => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.8) });
  blade(p, [15, 4], [21, 1.6], 2, LEAF, { n: 0, vein: LEAF[1] }); blade(p, [15, 4], [11, 1.6], 1.8, LEAF, { n: 0, vein: LEAF[1] });
  outline(p, [[veined(LEAF), ...LEAF_INK], [SOIL, ...SOIL_INK]]);
  return p;
}
// a seedling over a cut-away block of soil; the roots are drawn pale on the dark soil so they read at a glance
function rootScene(p, draw) {
  stem(p, [[16, 9], [16, 4]], LEAF, 2);
  blade(p, [16, 4], [11, 1.5], 2.2, LEAF, { n: 0, vein: LEAF[1] }); blade(p, [17, 4], [21.5, 1.5], 2.2, LEAF, { n: 0, vein: LEAF[1] });
  const DIRT = ramp5('#6E4428');
  for (let y = 8; y <= 30; y++) for (let x = 3; x <= 28; x++) {
    const edge = y > 27 && (x < 3 + (y - 27) * 1.5 || x > 28 - (y - 27) * 1.5);
    if (!edge) p.set(x, y, y === 8 ? GRASS[2] : y === 9 ? GRASS[3] : DIRT[(x * 5 + y * 3) % 11 === 0 ? 3 : (x + y * 7) % 13 === 0 ? 1 : 2]);
  }
  outline(p, [[veined(LEAF), ...LEAF_INK], [GRASS, ...ink(GRASS)]], ink(DIRT));
  draw(); return p;
}
function taproot() {
  const p = fresh();
  return rootScene(p, () => {
    for (let y = 10; y <= 29; y++) {                                   // the main root tapers and wanders a little
      const t = (y - 10) / 19, w = Math.max(1, Math.round(4.6 * (1 - t) + 0.5)), cx = 16.2 + Math.sin(y * 0.42) * 0.8;
      for (let k = 0; k < w; k++) p.set(Math.round(cx - w / 2) + k, y, ROOT[w === 1 ? 2 : k === 0 ? 0 : k === w - 1 ? 2 : 1]);
    }
    for (const [y, d, l] of [[13, -1, 8], [15, 1, 8], [18, -1, 7], [20, 1, 7], [23, -1, 5], [25, 1, 4]]) stem(p, [[16 + d, y], [16 + d * l * 0.55, y + l * 0.3], [16 + d * l, y + l * 0.7]], ROOT, 1);
  });
}
function fibrous() {
  const p = fresh();
  return rootScene(p, () => {
    for (const [ex, ey] of [[5, 25], [8, 28], [12, 29], [16, 29], [20, 29], [24, 28], [27, 24], [6, 18], [26, 17]]) {
      const mx = (16 + ex) / 2 + (ex < 16 ? -1.5 : ex > 16 ? 1.5 : 0.8), my = (10 + ey) / 2 + 1;
      stem(p, [[16, 10], [mx, my], [ex, ey]], ROOT, 1);
    }
  });
}
function cactus() {
  const p = fresh();
  const body = (x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = (x - x0 + 0.5) / (x1 - x0 + 1), top = y - y0 < 3 && Math.abs(t - 0.5) > [0.25, 0.4, 0.48][y - y0]; if (top) continue;
    const rib = Math.floor(t * 4) !== Math.floor((t + 1 / (x1 - x0 + 1)) * 4) && x < x1;   // groove between ribs
    p.set(x, y, CACT[rib ? 3 : t < 0.25 ? 1 : t < 0.7 ? 2 : 3]); } };
  body(12, 20, 1, 24);                                                  // column
  body(3, 7, 9, 19); body(5, 12, 17, 20);                               // left arm and its elbow
  body(24, 28, 5, 15); body(20, 26, 13, 16);                            // right arm
  for (const [x, y] of [[14, 5], [17, 9], [14, 14], [18, 18], [5, 12], [26, 9], [14, 21]]) { p.set(x, y, CACT[0]); p.set(x, y + 1, CACT[1]); }  // areoles
  for (let y = 24; y <= 30; y++) for (let x = 7 + (y > 26 ? y - 26 : 0); x <= 25 - (y > 26 ? y - 26 : 0); x++) {    // pot with a rim
    const t = (x - 7) / 18; p.set(x, y, y <= 25 ? POT[y === 24 ? 1 : 2] : POT[t < 0.25 ? 1 : t < 0.75 ? 2 : 3]);
  }
  for (let x = 8; x <= 24; x++) p.set(x, 26, POT[4]);
  outline(p, [[CACT, ...ink(CACT)], [POT, ...ink(POT)]]);
  return p;
}

// ---------- animals (extra frames animate them on the stage: see skin.css .hd-anim) ----------
const FROG = ramp5('#5DBB4E'), CREAM = ramp5('#F2E7B8'), BIRD = ramp5('#4A8FD8'), BEAK = ramp5('#F2A63A'), FISH = ramp5('#F28C38');
const ANT = ramp5('#6A3B2E'), CAMEL = ramp5('#C8955A'), SAND = ramp5('#E8C98A'), WORM = ramp5('#E88A92'), TAD = ramp5('#5E6B46');
const BUG = ramp5('#6B6258'), WING = ['#F4FAFF', '#E2F0FA', '#C8DCEB', '#A9C2D6', '#8AA6BE'], EGG = ramp5('#F0E2C6'), COCOON = ramp5('#A87A4A');
const WHITE = '#FFFFFF', PUPIL = '#1C1620';
function eye(p, x, y, { big = false } = {}) {            // white with a dark pupil and a glint that is meant to stand alone
  if (big) { p.rect(x - 1, y - 1, 3, 3, WHITE); p.rect(x, y - 1, 2, 3, PUPIL); } else { p.rect(x, y, 2, 2, PUPIL); }
  p.set(x, y - (big ? 1 : 0), WHITE); keep(p, x, y - (big ? 1 : 0));
}
function frog() {
  const draw = closed => {
    const p = fresh();
    ell(p, 6.5, 19.5, 5.5, 3.6, FROG, { rot: -0.35 }); ell(p, 25.5, 19.5, 5.5, 3.6, FROG, { rot: 0.35 });   // back legs
    for (const [x0, d] of [[1, 1], [30, -1]]) for (let i = 0; i < 4; i++) p.set(x0 + d * i * 2, 24 + (i % 2), FROG[2]);   // webbed toes
    ell(p, 16, 15.5, 11, 7.6, FROG, { rim: 0.12 });
    ell(p, 16, 19, 6.5, 3.6, CREAM);
    for (const x of [10, 22]) { p.rect(x - 2, 21, 4, 3, FROG[2]); p.rect(x - 3, 23, 6, 1, FROG[1]); }       // front feet
    for (const ex of [10.5, 21.5]) {
      ell(p, ex, 7.8, 4.3, 4.6, FROG);
      if (closed) { for (let x = Math.round(ex) - 3; x <= Math.round(ex) + 2; x++) p.set(x, 8, FROG[4]); }
      else { ell(p, ex, 7.6, 3, 3, [WHITE, WHITE, WHITE, '#D7DBCF', '#D7DBCF']); eye(p, Math.round(ex) - 1, 8, { big: true }); }
    }
    for (let x = 12; x <= 20; x++) p.set(x, 16 + (x === 12 || x === 20 ? -1 : 0), FROG[4]);      // smile
    p.set(14, 13, FROG[4]); p.set(18, 13, FROG[4]);                                              // nostrils
    outline(p, [[FROG, ...ink(FROG)], [CREAM, ...ink(FROG)], [[WHITE, '#D7DBCF', PUPIL], ...ink(FROG)]]);
    return p;
  };
  return [draw(false), draw(true)];
}
frog.anim = 'blink';
function bird() {
  const BELLY = [CREAM[1], CREAM[1], CREAM[2], CREAM[3], CREAM[3]];
  const draw = up => {
    const p = fresh();
    poly(p, [[8, 15], [3, 12], [3.5, 20.5], [8.5, 20]], (x, y) => BIRD[y < 16 ? 2 : 3]);                       // tail
    ell(p, 14.5, 17.5, 8.6, 6.6, BIRD, { rot: -0.12 });
    ell(p, 16.5, 20.5, 5.6, 3.4, BELLY, { bias: 0.1 });
    ell(p, 23.2, 11.5, 5.6, 5.2, BIRD, { rim: 0.12 });
    poly(p, [[27.6, 10.2], [31.2, 12.2], [27.6, 13.6]], (x, y) => BEAK[y < 12 ? 1 : 3]);                        // beak
    eye(p, 24, 10, { big: true });
    if (up) poly(p, [[11, 15], [7, 6], [12.5, 7.5], [18.5, 14]], (x, y) => BIRD[x + y < 21 ? 1 : 2]);        // wing raised
    else ell(p, 12.5, 17.5, 6.4, 3.6, BIRD, { rot: 0.3, bias: -0.25, rim: 0.2 });                              // wing folded
    for (const x of [13, 18]) { seg(p, x, 24, x, 27, BEAK[3]); p.set(x - 1, 28, BEAK[3]); p.set(x + 1, 28, BEAK[3]); p.set(x, 28, BEAK[3]); }   // legs
    outline(p, [[BIRD, ...ink(BIRD)], [BELLY, ...ink(BIRD)], [BEAK, ...ink(BIRD)]]);
    return p;
  };
  return [draw(false), draw(true)];
}
bird.anim = 'flick';
function fish() {
  const draw = flick => {
    const p = fresh();
    poly(p, flick ? [[21, 16], [30.5, 11], [28, 17], [29.5, 23.2]] : [[21, 16], [30.5, 9.3], [28.5, 16], [30.5, 22.7]], (x, y) => FISH[y < 16 ? 2 : 3]);   // tail
    poly(p, [[9, 10], [14, 7.8], [18, 10.2]], FISH[3]);                                                       // dorsal fin
    ell(p, 13, 16, 10, 6.6, FISH, { rim: 0.1 });
    for (let y = 12; y <= 20; y += 3) for (let x = 12 + (y % 2); x <= 19; x += 3) if (p.get(x, y) === FISH[2] || p.get(x, y) === FISH[1]) { p.set(x, y, FISH[3]); p.set(x + 1, y + 1, FISH[3]); }   // scales
    for (let y = 12; y <= 19; y++) p.set(9 + (y > 13 && y < 18 ? 1 : 0), y, FISH[3]);                       // gill
    ell(p, 14, 19.5, 3.2, 1.6, FISH, { rot: 0.5, bias: -0.3 });                                           // side fin
    eye(p, 6, 14, { big: true });
    outline(p, [[FISH, ...inkW(FISH)]]);
    return p;
  };
  return [draw(false), draw(true)];
}
fish.anim = 'swim';
function ant() {
  const draw = step => {
    const p = fresh();
    const legs = step ? [[13, 18, 8, 25], [14, 18, 15, 26], [15, 18, 21, 25]] : [[13, 18, 10, 26], [14, 18, 13, 25], [15, 18, 19, 26]];
    for (const [x0, y0, x1, y1] of legs) { seg(p, x0, y0, (x0 + x1) / 2 + (x1 < x0 ? -1 : 1), y0 + 3, ANT[3]); seg(p, (x0 + x1) / 2 + (x1 < x0 ? -1 : 1), y0 + 3, x1, y1, ANT[3]); }
    ell(p, 24, 16.5, 6.4, 4.8, ANT, { rim: 0.12 });
    ell(p, 14.5, 16, 3.4, 2.6, ANT);
    ell(p, 7.6, 15.5, 4.2, 3.8, ANT, { rim: 0.12 });
    stem(p, [[6, 12.5], [5, 9], [3.5, 6.5]], ANT, 1); stem(p, [[8.5, 12], [8.5, 8.5], [7, 6]], ANT, 1);    // antennae
    eye(p, 5, 15);
    outline(p, [[ANT, ...inkW(ANT)]]);
    return p;
  };
  return [draw(false), draw(true)];
}
ant.anim = 'walk';
function camel() {
  const p = fresh();
  for (let y = 28; y <= 30; y++) { const w = [9, 13, 14.5][y - 28]; for (let x = Math.round(15.5 - w); x <= Math.round(15.5 + w); x++) p.set(x, y, SAND[y === 28 ? 1 : y === 30 ? 3 : 2]); }   // a low dune under its feet
  for (const [x, far] of [[8, 1], [11, 0], [19, 1], [22, 0]]) {                                             // legs with knees; far legs darker
    const c = CAMEL[far ? 3 : 2], d = CAMEL[far ? 4 : 3];
    for (let y = 19; y <= 28; y++) { p.set(x, y, c); p.set(x + 1, y, d); }
    p.set(x - 1, 24, c); p.set(x - 1, 28, c);
  }
  ell(p, 12, 10.5, 5.8, 5, CAMEL);                                                                          // the hump
  ell(p, 14.5, 15.8, 10.4, 5.4, CAMEL);
  stem(p, [[22, 14], [24.5, 10], [26, 6.5]], CAMEL, 3);                                                     // neck
  ell(p, 27, 5.8, 3.9, 2.7, CAMEL, { rot: 0.2 });
  seg(p, 2.5, 13, 4, 18, CAMEL[3]);                                                                        // tail
  p.set(30, 6, CAMEL[4]); eye(p, 26, 5);
  outline(p, [[CAMEL, ...inkW(CAMEL)], [SAND, ...inkW(CAMEL)]]);
  return p;
}
function worm() {
  const draw = ph => {
    const p = fresh();
    for (let x = 1; x <= 27; x++) {
      const y = 21.5 + Math.sin(x * 0.42 + ph) * 1.8, ring = x % 3 === 0;
      for (let k = -1; k <= 2; k++) p.set(x, Math.round(y) + k, ring ? WORM[3] : WORM[k <= -1 ? 1 : k === 2 ? 3 : 2]);
    }
    p.set(27, Math.round(21.5 + Math.sin(27 * 0.42 + ph) * 1.8), WORM[0]);
    outline(p, [[WORM, ...inkW(WORM)]]);
    return p;
  };
  return [draw(0), draw(Math.PI * 0.6)];
}
worm.anim = 'wiggle';
function tadpole() {
  const draw = ph => {
    const p = fresh();
    for (let x = 12; x <= 30; x++) {                                     // tail: a thin fin that wiggles
      const t = (x - 12) / 18, w = 3.2 * (1 - t) + 0.6, y = 20 + Math.sin(t * 4 + ph) * 1.6 * t;
      for (let yy = Math.round(y - w); yy <= Math.round(y + w); yy++) p.set(x, yy, Math.abs(yy - y) < 1 ? TAD[3] : TAD[1]);
    }
    ell(p, 8.5, 20, 6.8, 5.6, TAD, { rim: 0.12 });
    eye(p, 5, 18, { big: true });
    outline(p, [[TAD, ...ink(TAD)]]);
    return p;
  };
  return [draw(0), draw(2.2)];
}
tadpole.anim = 'wiggle';
function mosquito() {
  const draw = up => {
    const p = fresh();
    for (const [x0, x1, y1] of [[13, 7, 28], [16, 15, 29], [19, 25, 28]]) { seg(p, x0, 21, (x0 + x1) / 2, 25, BUG[3]); seg(p, (x0 + x1) / 2, 25, x1, y1, BUG[3]); }   // legs
    if (up) { ell(p, 14, 13.5, 6, 2.4, WING, { rot: -0.9 }); ell(p, 20, 13, 6, 2.4, WING, { rot: -0.5 }); }
    else { ell(p, 13, 15.5, 6.5, 2.4, WING, { rot: -0.35 }); ell(p, 20, 15, 6.5, 2.4, WING, { rot: -0.15 }); }
    ell(p, 23.5, 21, 5.4, 2.3, BUG, { rot: 0.15 });
    for (const x of [21, 24, 27]) { p.set(x, 21, BUG[1]); p.set(x, 22, BUG[1]); }                            // stripes
    ell(p, 16.5, 20.5, 3.6, 3, BUG, { rim: 0.15 });
    ell(p, 12, 20.5, 2.4, 2.2, BUG);
    seg(p, 10, 21, 2, 23.5, BUG[3]);                                                                          // proboscis
    eye(p, 11, 20);
    outline(p, [[BUG, ...ink(BUG)], [WING, '#7E95A8', '#5C7083']]);
    return p;
  };
  return [draw(false), draw(true)];
}
mosquito.anim = 'buzz';
function larva() {
  const draw = ph => {
    const p = fresh();
    for (let i = 0; i < 7; i++) { const x = 8 + i * 3.4, y = 21 + (i % 2 ? ph : -ph) * 0.5; ell(p, x, y, 2.6 - i * 0.12, 3.4 - i * 0.18, CREAM, { rim: 0.2 }); }
    ell(p, 5.5, 20.5, 2.8, 3, COCOON);
    seg(p, 30, 21, 30, 18, CREAM[3]);
    outline(p, [[CREAM, ...inkW(COCOON)], [COCOON, ...inkW(COCOON)]]);
    return p;
  };
  return [draw(1), draw(-1)];
}
larva.anim = 'wiggle';
function pupa() {
  const p = fresh();
  seg(p, 13, 3, 13, 8, COCOON[3]);
  ell(p, 14.5, 17.5, 5.4, 10.3, COCOON, { rot: 0.08 });
  for (const y of [13, 17, 21, 25]) for (let x = 10; x <= 19; x++) if (p.get(x, y) && p.get(x, y) !== COCOON[0]) p.set(x, y, COCOON[3]);
  outline(p, [[COCOON, ...inkW(COCOON)]]);
  return p;
}
function egg() {
  const p = fresh();
  ell(p, 16, 15.5, 11.6, 13.4, EGG, { rot: 0.05 });
  for (const [x, y] of [[12, 19], [19, 22], [20, 13], [14, 25]]) { p.set(x, y, EGG[3]); p.set(x + 1, y, EGG[3]); }
  outline(p, [[EGG, ...inkW(COCOON)]]);
  return p;
}

// ---------- lesson objects ----------
const RED = ramp5('#D9443A'), BLUE = ramp5('#3A6FD8'), STEEL = ['#F4F6F8', '#D4DAE0', '#A9B3BD', '#7E8994', '#5A6470'];
const GLASS = ['#FFFFFF', '#E6F6FC', '#C6E7F4', '#9CCDE3', '#77AFCB'], WATER = ramp5('#4AA0E6'), SUNY = ramp5('#FFC83A'), ORANGE = ramp5('#F28A1E');
const CARROT = ramp5('#F07A24'), STONE = ramp5('#B9A98F'), ROCK = ramp5('#8E9098'), OCEAN = ramp5('#3A86D6'), LAND = ramp5('#5DB548');
const PLAN = ramp5('#E8A25A'), RING = ramp5('#D9C49A'), BRASS = ramp5('#D9A441'), MOON = ramp5('#EDE3B4'), WOOD = ramp5('#A8703C');
const CLOUD = ['#FFFFFF', '#F3F8FC', '#DDE8F2', '#BCCBDA', '#98AABD'];
const sphere = (nx, ny) => { const q = nx * nx + ny * ny; if (q > 1) return null; return nx * LIGHT[0] + ny * LIGHT[1] + Math.sqrt(1 - q) * LIGHT[2]; };
// a tube bent into any path: `across` in [-1, 1] across the tube, (dx, dy) the outward direction at that point
const tube = (across, dx, dy) => { const nz = Math.sqrt(Math.max(0, 1 - across * across)); return across * dx * LIGHT[0] + across * dy * LIGHT[1] + nz * LIGHT[2]; };

function magnet() {
  const p = fresh(), cx = 16, cy = 13.5, ro = 13.2, ri = 6.4, mid = (ro + ri) / 2, hw = (ro - ri) / 2;
  for (let y = 2; y < 28; y++) for (let x = 2; x < 30; x++) {
    const X = x + 0.5, Y = y + 0.5; let l = null;
    if (Y < cy) { const c = X < cx ? cx - mid : cx + mid; if (Math.abs(X - c) <= hw) l = tube((X - c) / hw, 1, 0); }
    else { const r = Math.hypot(X - cx, Y - cy); if (Math.abs(r - mid) <= hw) l = tube((r - mid) / hw, (X - cx) / r, (Y - cy) / r); }
    if (l === null) continue;
    const b = band(l), steel = Y < 7.5;                                 // bare steel at the poles
    p.set(x, y, steel ? STEEL[Math.min(3, Math.max(1, b))] : (X < cx ? RED : BLUE)[Math.max(1, b)]);
  }
  outline(p, [[RED, ...inkW(RED)], [[...BLUE, ...STEEL], ...ink(BLUE)]]);
  return p;
}
function magnifier() {
  const p = fresh(), cx = 15.8, cy = 11.2, ro = 10.1, ri = 7.5;
  for (let i = 0; i <= 10; i++) { const t = i / 10, x = 22.5 + t * 7.5, y = 19.5 + t * 8.5; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < 2) p.set(Math.round(x + a), Math.round(y + b), WOOD[a + b < 0 ? 1 : a + b > 0 ? 3 : 2]); }
  for (let y = 0; y < 23; y++) for (let x = 4; x < 28; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, r = Math.hypot(X, Y);
    if (r <= ri) { const ang = Math.atan2(Y, X), hl = r > ri * 0.42 && r < ri * 0.78 && ang < -1.75 && ang > -2.9;
      p.set(x, y, hl ? GLASS[0] : r > ri - 1.6 && X + Y > 2 ? GLASS[3] : GLASS[r < ri * 0.5 ? 1 : 2]); }
    else if (r <= ro) p.set(x, y, STEEL[band(tube((r - (ro + ri) / 2) / ((ro - ri) / 2), X / r, Y / r))]);
  }
  outline(p, [[STEEL, ...ink(STEEL)], [GLASS, ...ink(STEEL)], [WOOD, ...inkW(WOOD)]]);
  return p;
}
function sun() {
  const draw = long => {
    const p = fresh(), cx = 14.7, cy = 12.8;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + (long ? 0 : Math.PI / 8), tip = long ? 12.2 : 10.6, w = 2.2, ca = Math.cos(a), sa = Math.sin(a);
      poly(p, [[cx + ca * 8.6 - sa * w, cy + sa * 8.6 + ca * w], [cx + ca * tip, cy + sa * tip], [cx + ca * 8.6 + sa * w, cy + sa * 8.6 - ca * w]], SUNY[ca + sa < -0.3 ? 1 : 2]);
    }
    ell(p, cx, cy, 8, 8, SUNY, { bias: 0.1 });
    outline(p, [[SUNY, '#7A4408', '#4E2A04']]);
    return p;
  };
  return [draw(true), draw(false)];
}
sun.anim = 'shine';
function star() {
  const p = fresh(), cx = 16, cy = 14.2, R = 13.3, r = 5.6, pts = [];
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, d = k % 2 ? r : R; pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
  poly(p, pts, (x, y) => {                                                   // bevelled: each point has a lit and a shaded facet
    const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx), k = Math.round((a + Math.PI / 2) / (2 * Math.PI / 5)), pa = -Math.PI / 2 + k * 2 * Math.PI / 5;
    const sd = Math.sin(a - pa) >= 0 ? 1 : -1, nx = Math.cos(pa + sd * Math.PI / 2) * 0.7 + Math.cos(pa) * 0.3, ny = Math.sin(pa + sd * Math.PI / 2) * 0.7 + Math.sin(pa) * 0.3;
    const l = -(nx + ny) * 0.7; return SUNY[l > 0.35 ? 1 : l > -0.2 ? 2 : 3];
  });
  ell(p, cx - 2, cy - 2.5, 1.4, 1.4, [SUNY[0], SUNY[0], SUNY[0], SUNY[1], SUNY[1]]);
  outline(p, [[SUNY, '#7A4408', '#4E2A04']]);
  return p;
}
function cloud() {
  const p = fresh();
  ell(p, 16, 16.5, 12.6, 3.6, CLOUD); ell(p, 9.5, 13.5, 6, 5.4, CLOUD); ell(p, 23.5, 13.5, 6.4, 5.4, CLOUD); ell(p, 16.5, 10.8, 7.2, 6.4, CLOUD);
  outline(p, [[CLOUD, '#4E6480', '#34475E']]);
  for (const [x, y] of [[7, 22], [12, 24], [17, 22], [22, 24], [26, 22]]) seg(p, x, y, x - 1, y + 3, WATER[3]);   // rain
  return p;
}
function moon() {
  const p = fresh();
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const X = x + 0.5, Y = y + 0.5;
    if (Math.hypot(X - 14, Y - 14.8) > 13 || Math.hypot(X - 20.5, Y - 13.2) < 11.2) continue;
    const l = sphere((X - 14) / 13, (Y - 14.8) / 13); p.set(x, y, MOON[band(l + 0.15)]);
  }
  for (const [x, y, r] of [[5, 13, 1.6], [7, 20, 1.2], [9, 8, 1]]) ell(p, x, y, r, r, [MOON[3], MOON[3], MOON[3], MOON[2], MOON[2]]);   // craters
  outline(p, [[MOON, '#5A5232', '#3C361E']]);
  return p;
}
function earth() {
  const p = fresh(), cx = 16, cy = 16, R = 14.8;
  const land = (u, v) => [[-0.35, -0.3, 0.42, 0.3], [0.3, 0.35, 0.33, 0.42], [-0.15, 0.55, 0.18, 0.12], [0.5, -0.45, 0.15, 0.1]].some(([a, b, ra, rb]) => ((u - a) / ra) ** 2 + ((v - b) / rb) ** 2 < 1 + 0.25 * Math.sin(u * 13 + v * 7));
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const u = (x + 0.5 - cx) / R, v = (y + 0.5 - cy) / R, l = sphere(u, v); if (l === null) continue;
    p.set(x, y, (land(u, v) ? LAND : OCEAN)[band(l)]);
  }
  for (const [x0, y0, n] of [[9, 7, 5], [18, 21, 4]]) for (let i = 0; i < n; i++) p.set(x0 + i, y0 + (i > 2 ? 1 : 0), CLOUD[0]);   // cloud wisps
  outline(p, [[OCEAN, ...ink(OCEAN)], [LAND, ...ink(OCEAN)], [CLOUD, ...ink(OCEAN)]]);
  return p;
}
function planet() {
  const p = fresh(), cx = 16, cy = 14.6, rot = -0.18, c = Math.cos(rot), s = Math.sin(rot);
  const ring = front => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, u = (X * c + Y * s) / 15, v = (-X * s + Y * c) / 4.4, q = u * u + v * v;
    if (q > 1 || q < 0.58 || (v > 0) !== front) continue; p.set(x, y, RING[u < -0.3 ? 1 : u > 0.5 ? 3 : 2]); } };
  ring(false);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const u = (x + 0.5 - cx) / 8.8, v = (y + 0.5 - cy) / 8.8, l = sphere(u, v); if (l === null) continue;
    const stripe = Math.floor((v + 1) * 4) % 2; p.set(x, y, PLAN[Math.min(4, band(l) + (stripe && band(l) < 4 ? 1 : 0))]);
  }
  ring(true);
  outline(p, [[PLAN, ...inkW(PLAN)], [RING, ...inkW(PLAN)]]);
  return p;
}
function stone() {
  const p = fresh();
  ell(p, 14.7, 22.6, 11.3, 6.1, STONE);
  for (const [x, y] of [[9, 23], [17, 21], [20, 25]]) { p.set(x, y, STONE[3]); p.set(x + 1, y, STONE[3]); }
  outline(p, [[STONE, ...inkW(STONE)]]);
  return p;
}
function rock() {
  const p = fresh(), facets = [[8, 17, 1], [17, 13.5, 1], [24, 17.5, 3], [12.5, 22.5, 2], [23.5, 23.5, 4], [4, 23, 2]];
  poly(p, [[1.5, 24.5], [4.5, 16.5], [9, 12.5], [16, 10.8], [22.5, 12], [27, 15.5], [28.5, 22], [25.5, 25.8], [5, 25.8]], (x, y) => {
    const f = facets.reduce((b, q) => Math.hypot(x + 0.5 - q[0], y + 0.5 - q[1]) < Math.hypot(x + 0.5 - b[0], y + 0.5 - b[1]) ? q : b);
    return ROCK[f[2]];
  });
  seg(p, 15, 14, 17, 19, ROCK[4]); seg(p, 17, 19, 16, 22, ROCK[4]);        // a crack
  outline(p, [[ROCK, ...ink(ROCK)]]);
  return p;
}
function drop() {
  const p = fresh(), cx = 16, cy = 19.6, R = 9.4;
  for (let y = 1; y < 30; y++) for (let x = 4; x < 28; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5;
    const hw = Y < cy ? R * Math.pow((Y - 1) / (cy - 1), 1.25) : Math.sqrt(Math.max(0, R * R - (Y - cy) ** 2));
    if (Math.abs(X) > hw) continue;
    const l = sphere(X / R, Math.max(-1, (Y - cy) / R)); p.set(x, y, WATER[band((l ?? 0.3) + 0.05)]);
  }
  for (const [x, y] of [[11, 15], [11, 16], [12, 14], [11, 17], [12, 22]]) p.set(x, y, WATER[0]);   // glint
  outline(p, [[WATER, ...ink(WATER)]]);
  return p;
}
function flame() {
  const OUT = ['#FFD27A', '#FFB040', '#F27A22', '#D9501A', '#B23E16'], MID = ['#FFF4B0', '#FFE27A', '#FFD040'], CORE = '#FFFDEB';
  const draw = lean => {
    const p = fresh(), cx = 15.8, cy = 19.8, R = 9.8, tip = [15 + lean * 3, 1.5];
    const inside = (x, y, k) => {                                          // k scales the flame toward its base
      const X = (x + 0.5 - cx) / k, Y = (y + 0.5 - cy) / k + cy;
      if (Y >= cy) return Math.hypot(X, Y - cy) <= R;
      const t = (cy - Y) / (cy - tip[1]); if (t > 1) return false;
      const centre = (tip[0] - cx) * t * t, hw = R * Math.pow(1 - t, 0.9) * (1 + 0.12 * Math.sin(t * 9 + lean));
      return Math.abs(X - centre) <= hw;
    };
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      if (inside(x, y, 0.36)) p.set(x, y, CORE); else if (inside(x, y, 0.66)) p.set(x, y, MID[y > 22 ? 2 : y > 16 ? 1 : 0]);
      else if (inside(x, y, 1)) p.set(x, y, OUT[x + y < 30 ? 1 : x > 20 ? 3 : 2]);
    }
    outline(p, [[[...OUT, ...MID, CORE], '#8E2E12', '#5E1C0A']]);
    return p;
  };
  return [draw(0), draw(1)];
}
flame.anim = 'flicker';
function orange() {
  const p = fresh();
  ell(p, 17.3, 17.2, 12.5, 11.8, ORANGE);
  for (let y = 9; y <= 25; y += 3) for (let x = 9 + (y % 2) * 2; x <= 26; x += 4) { const c = p.get(x, y); if (c === ORANGE[2] || c === ORANGE[1]) { p.set(x, y, ORANGE[3]); p.set(x + 1, y, ORANGE[3]); } }   // pores
  ell(p, 12, 11, 2.4, 1.8, [ORANGE[0], ORANGE[0], ORANGE[0], ORANGE[1], ORANGE[1]], { rot: -0.6 });
  stem(p, [[17, 6], [17.5, 3.5]], WOOD, 2);
  blade(p, [18.5, 4], [24.5, 1.2], 2.2, LEAF, { n: 0, vein: LEAF[1] });
  outline(p, [[ORANGE, ...inkW(ORANGE)], [WOOD, ...inkW(WOOD)], [veined(LEAF), ...LEAF_INK]]);
  return p;
}
function carrot() {
  const p = fresh();
  for (const [tx, ty, w] of [[14.5, 1.5, 1.7], [18.5, 0.8, 1.9], [22.5, 2, 1.7]]) blade(p, [18.5, 8.5], [tx, ty], w, LEAF, { n: 0, vein: LEAF[1] });
  for (let y = 8; y <= 29; y++) {
    const t = (y - 8) / 21, hw = 4.6 * Math.pow(1 - t, 0.85) + 0.3, cx = 18.5 - t * 1.2;
    for (let x = Math.round(cx - hw); x <= Math.round(cx + hw - 0.5); x++) { const a = (x + 0.5 - cx) / hw; p.set(x, y, CARROT[a < -0.45 ? 1 : a < 0.35 ? 2 : 3]); }
  }
  for (const y of [12, 16, 20, 24]) for (let x = 18; x <= 21; x++) if (p.get(x, y)) p.set(x - (y % 8 ? 0 : 2), y, CARROT[4]);   // ridges
  outline(p, [[CARROT, ...inkW(CARROT)], [veined(LEAF), ...LEAF_INK]]);
  return p;
}
function glassBody(p, top, bot, x0t, x1t, x0b, x1b, level, liquid) {
  for (let y = top; y <= bot; y++) {
    const t = (y - top) / (bot - top), x0 = Math.round(x0t + (x0b - x0t) * t), x1 = Math.round(x1t + (x1b - x1t) * t);
    for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1, wet = y >= level && !edge && y < bot - 1, f = (x - x0) / Math.max(1, x1 - x0);
      p.set(x, y, edge ? GLASS[3] : y >= bot - 1 ? GLASS[2] : wet ? liquid[y === level ? 1 : f > 0.75 ? 3 : 2] : GLASS[f < 0.2 ? 0 : 1]);
    }
    if (y > top + 1 && y < bot - 2) p.set(Math.round(x0t + (x0b - x0t) * t) + 2, y, GLASS[0]);                  // highlight stripe
  }
}
function waterGlass() {
  const p = fresh();
  glassBody(p, 3, 28, 6, 27, 8, 25, 14, WATER);
  outline(p, [[[...GLASS, ...WATER], ...ink(WATER)]]);
  return p;
}
function beaker() {
  const p = fresh();
  glassBody(p, 5, 28, 5, 26, 5, 26, 16, WATER);
  for (let x = 4; x <= 27; x++) p.set(x, 4, GLASS[2]); p.set(3, 3, GLASS[2]); p.set(4, 3, GLASS[2]);          // rim and spout
  for (const y of [9, 13, 17, 21]) for (let x = 21; x <= 24; x++) if (x < 24 || y % 8 === 1) p.set(x, y, STEEL[4]);   // measuring marks
  outline(p, [[[...GLASS, ...WATER, STEEL[4]], ...ink(WATER)]]);
  return p;
}
function thermo() {
  const p = fresh(), MERC = ramp5('#E0443A');
  for (let y = 2; y <= 22; y++) for (let x = 13; x <= 18; x++) {
    const inner = x === 15 || x === 16, wet = inner && y >= 9;
    p.set(x, y, wet ? MERC[x === 15 ? 1 : 2] : inner ? GLASS[1] : x === 13 ? GLASS[0] : x === 18 ? GLASS[3] : GLASS[2]);
  }
  for (const x of [13, 14, 17, 18]) p.set(x, 1, null);
  ell(p, 16, 25.2, 6.2, 4.8, MERC);
  for (let y = 4; y <= 20; y += 4) for (let x = 20; x <= (y % 8 === 0 ? 24 : 22); x++) p.set(x, y, STEEL[4]);   // scale
  outline(p, [[[...GLASS, ...MERC, STEEL[4]], ...inkW(MERC)]]);
  return p;
}
function nail() {
  const p = fresh();
  for (let y = 1; y <= 4; y++) for (let x = 9; x <= 22; x++) p.set(x, y, STEEL[y === 1 ? 0 : y === 4 ? 3 : x < 12 ? 1 : x > 19 ? 3 : 2]);
  for (let y = 5; y <= 23; y++) for (let x = 13; x <= 18; x++) p.set(x, y, STEEL[x === 13 ? 1 : x === 14 ? 0 : x < 17 ? 2 : x === 17 ? 3 : 4]);
  poly(p, [[13, 23.5], [19, 23.5], [16.2, 30.5]], (x, y) => STEEL[x < 16 ? 1 : 3]);
  outline(p, [[STEEL, ...ink(STEEL)]]);
  return p;
}
function compass() {
  const p = fresh(), cx = 16, cy = 15.2, ro = 13.2, ri = 10.2, DIAL = ['#FFFDF6', '#F2EAD6'];
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, r = Math.hypot(X, Y);
    if (r <= ri) p.set(x, y, DIAL[X + Y > 6 ? 1 : 0]);
    else if (r <= ro) p.set(x, y, BRASS[band(tube((r - (ro + ri) / 2) / ((ro - ri) / 2), X / r, Y / r))]);
  }
  for (const [x, y, w, h] of [[15, 6, 2, 2], [15, 23, 2, 2], [7, 15, 2, 2], [24, 15, 2, 2]]) p.rect(x, y, w, h, STEEL[3]);   // N E S W marks
  poly(p, [[16, 8], [18.6, 15.2], [13.4, 15.2]], (x, y) => RED[x < 16 ? 1 : 3]);                              // north (red) and south halves
  poly(p, [[13.4, 15.2], [18.6, 15.2], [16, 22.5]], (x, y) => STEEL[x < 16 ? 2 : 3]);
  p.rect(15, 14, 2, 2, BRASS[1]);
  outline(p, [[BRASS, ...inkW(BRASS)]]);
  return p;
}

// ---------- more lesson objects ----------
const SKIN = ramp5('#F0B285'), YWOOD = ramp5('#F2C14E'), COAL = ramp5('#4A4A56'), RUBBER = ['#6A6A74', '#4E4E58', '#3A3A44', '#2C2C34', '#1E1E26'];
const BULB = ['#FFFDE8', '#FFF6B8', '#FFE680', '#F2C84A', '#D9A632'], NAVY = ramp5('#3A6FD8'), PAPER = ['#FFFFFF', '#F7F7F2', '#E8E8E0', '#C8C8BE', '#A8A89E'];
const CRUMB = ramp5('#F2D9A6'), CRUST = ramp5('#B8702E'), BUTTER = ramp5('#F7D85A'), ROOF = ramp5('#D9503A'), WALL = ramp5('#F2E3C2');
const PINK2 = ramp5('#F49AB0'), AMBER = ramp5('#9A5A22'), VIOLET = ramp5('#8A63D2'), SHIRT = ramp5('#4A8FD8'), ICE = ['#FFFFFF', '#E8F8FF', '#C8ECFA', '#9CD6F0', '#74B8DE'];
// a shaded box: lit top and left edges, shaded bottom and right edges
function box(p, x0, y0, x1, y1, R, { top = 1, left = 1, right = 3, bottom = 3, body = 2 } = {}) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p.set(x, y, R[y === y0 ? top : y === y1 ? bottom : x === x0 ? left : x === x1 ? right : body]);
}
function ruler() {
  const p = fresh();
  box(p, 1, 6, 30, 20, YWOOD);
  for (let x = 3, i = 0; x <= 28; x += 3, i++) for (let y = 7; y <= 7 + (i % 5 === 0 ? 6 : i % 5 === 2 ? 4 : 2); y++) p.set(x, y, YWOOD[4]);   // marks
  for (let x = 2; x <= 29; x++) p.set(x, 19, YWOOD[3]);
  outline(p, [[YWOOD, ...inkW(YWOOD)]]);
  return p;
}
function glass() {
  const p = fresh(), F = ramp5('#8A949E');
  box(p, 1, 1, 30, 27, F);
  for (const [x0, y0] of [[3, 3], [17, 3], [3, 15], [17, 15]]) {          // four panes with a diagonal shine
    for (let y = y0; y <= y0 + 10; y++) for (let x = x0; x <= x0 + 11; x++) { const d = (x - x0) + (y - y0); p.set(x, y, d === 5 || d === 6 || d === 9 ? ICE[0] : ICE[(x - x0) > 8 || (y - y0) > 8 ? 3 : 2]); }
  }
  outline(p, [[[...F, ...ICE], ...ink(F)]]);
  return p;
}
function hand() {
  const p = fresh();
  for (const [x, top, w] of [[8, 4, 3], [12, 1.5, 3], [16, 2.5, 3], [20, 5.5, 3]]) {               // fingers
    ell(p, x + 1.5, top + 1.5, 1.6, 1.6, SKIN);
    for (let y = Math.ceil(top + 1.5); y <= 17; y++) for (let k = 0; k < w; k++) p.set(x + k, y, SKIN[k === 0 ? 1 : k === w - 1 ? 3 : 2]);
  }
  ell(p, 4.6, 12.8, 2, 4.4, SKIN, { rot: -0.6 });                         // thumb
  ell(p, 14.5, 19.5, 8.4, 7.4, SKIN);                                       // palm
  for (let y = 25; y <= 28; y++) for (let x = 9; x <= 20; x++) p.set(x, y, SKIN[x < 11 ? 1 : x > 18 ? 3 : 2]);   // wrist
  for (const x of [11, 15, 19]) for (let y = 12; y <= 15; y++) p.set(x, y, SKIN[3]);                   // finger gaps
  outline(p, [[SKIN, ...inkW(SKIN)]]);
  return p;
}
function sieve() {
  const p = fresh();
  for (let y = 6; y <= 19; y++) for (let x = 2; x <= 25; x++) {          // the mesh bowl
    const u = (x + 0.5 - 13.5) / 11.5, v = (y + 0.5 - 6) / 13; if (u * u + v * v > 1) continue;
    p.set(x, y, (x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? STEEL[3] : STEEL[1]);
  }
  for (let x = 1; x <= 26; x++) { p.set(x, 4, STEEL[1]); p.set(x, 5, STEEL[2]); }                          // rim
  for (let x = 24; x <= 30; x++) { p.set(x, 19 + (x > 27 ? 1 : 0), WOOD[2]); p.set(x, 20 + (x > 27 ? 1 : 0), WOOD[3]); }   // handle
  outline(p, [[STEEL, ...ink(STEEL)], [WOOD, ...inkW(WOOD)]]);
  for (const [x, y] of [[9, 24], [13, 26], [17, 24], [11, 28], [15, 29]]) { p.set(x, y, YWOOD[1]); p.set(x + 1, y, YWOOD[2]); }   // flour falling through
  return p;
}
function iodine() {
  const p = fresh();
  box(p, 12, 1, 19, 6, RUBBER, { top: 1, left: 1, body: 2, right: 3, bottom: 3 });                       // dropper cap
  box(p, 7, 8, 24, 25, AMBER);                                                                            // bottle
  for (let x = 9; x <= 22; x++) for (let y = 7; y <= 8; y++) p.set(x, y, AMBER[1]);
  box(p, 9, 13, 22, 20, PAPER, { body: 1 });                                                              // label
  for (let x = 11; x <= 19; x++) { p.set(x, 15, PAPER[3]); if (x < 17) p.set(x, 18, PAPER[3]); }
  for (let y = 10; y <= 23; y++) p.set(9, y, AMBER[0]);
  outline(p, [[RUBBER, ...ink(RUBBER)], [[...AMBER, ...PAPER], ...inkW(AMBER)]]);
  ell(p, 15.5, 29, 1.6, 2, [VIOLET[1], VIOLET[1], VIOLET[3], VIOLET[3], VIOLET[3]]);                    // a drop of iodine
  return p;
}
function ice() {
  const p = fresh();
  poly(p, [[2, 9], [10, 3.5], [27, 3.5], [19, 9]], ICE[0]);                                               // top face
  poly(p, [[2, 9], [19, 9], [19, 23], [2, 23]], (x, y) => ICE[x === 2 || y === 9 ? 1 : (x + y) % 9 === 0 ? 1 : 2]);   // front
  poly(p, [[19, 9], [27, 3.5], [27, 17.5], [19, 23]], ICE[3]);                                            // side
  seg(p, 5, 12, 9, 12, ICE[0]); seg(p, 5, 13, 5, 16, ICE[0]);                                            // shine
  outline(p, [[ICE, ...ink(ICE)]]);
  return p;
}
function galaxy() {
  // a spiral disk seen at a tilt: a hot white core, two bright arms with dark dust lanes between, fading to deep violet
  const G = ['#FFFBEA', '#FFE9A8', '#F7C6E8', '#C9A2F2', '#9A7BE8', '#6E58C8', '#463A96', '#2A2468'];
  const draw = twinkle => {
    const p = fresh(), cx = 16, cy = 16, rx = 14.4, ry = 11.6, rot = -0.35, c = Math.cos(rot), s = Math.sin(rot);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, r = Math.hypot(u, v);
      if (r > 1) continue;
      const th = Math.atan2(v, u), arm = Math.cos(2 * (th - 2.6 * Math.log(r + 0.08)));
      let b = Math.pow(1 - r, 1.4) * 0.75 + Math.pow(Math.max(0, arm), 2) * 0.6 * (1 - r) + Math.exp(-r * r / 0.014) * 1.1;
      if (arm < -0.55 && r > 0.22 && r < 0.85) b *= 0.62;                                   // dust lane
      p.set(x, y, G[b > 1 ? 0 : b > 0.74 ? 1 : b > 0.55 ? 2 : b > 0.41 ? 3 : b > 0.29 ? 4 : b > 0.18 ? 5 : b > 0.09 ? 6 : 7]);
    }
    const stars = [[7, 9], [24, 21], [21, 8], [10, 22]];
    stars.forEach(([x, y], k) => { const on = (k % 2 === 0) !== twinkle; p.set(x, y, '#FFFFFF'); if (on) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(x + a, y + b, '#FFFFFF'); else p.set(x + 1, y, '#FFFFFF'); });
    return p;
  };
  return [draw(false), draw(true)];
}
galaxy.anim = 'shine';
function coal() {
  const p = fresh();
  for (const [cx, cy, rx, ry] of [[10, 17, 7.5, 6], [21, 16, 7.5, 6.5], [15.5, 11.5, 6, 5]]) ell(p, cx, cy, rx, ry, COAL, { rim: 0.12 });
  for (const [x, y] of [[8, 14], [19, 13], [14, 9]]) { p.set(x, y, COAL[0]); p.set(x + 1, y, COAL[0]); p.set(x, y + 1, COAL[1]); }   // glossy facets
  outline(p, [[COAL, '#1A1A22', '#0C0C12']]);
  return p;
}
function clip() {
  const p = fresh();
  stem(p, [[10, 25], [10, 7], [12, 4.5], [17, 4.5], [19, 7], [19, 22], [17, 24.5], [15, 24.5], [14, 22], [14, 10]], STEEL, 2);
  stem(p, [[10, 25], [12, 27.5], [21, 27.5], [23, 25], [23, 12]], STEEL, 2);
  outline(p, [[STEEL, ...ink(STEEL)]]);
  return p;
}
function wheel() {
  const p = fresh(), cx = 15.5, cy = 15, ro = 13.6, ri = 10.6;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, r = Math.hypot(X, Y);
    if (r <= ro && r > ri) p.set(x, y, RUBBER[band(tube((r - (ro + ri) / 2) / ((ro - ri) / 2), X / r, Y / r))]);
    else if (r <= ri && r > ri - 1.6) p.set(x, y, STEEL[X + Y < 0 ? 1 : 3]);
  }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; seg(p, cx + Math.cos(a) * 2.5, cy + Math.sin(a) * 2.5, cx + Math.cos(a) * 9.2, cy + Math.sin(a) * 9.2, STEEL[2]); }   // spokes
  ell(p, cx, cy, 2.6, 2.6, STEEL);
  outline(p, [[[...RUBBER, ...STEEL], '#1A1A22', '#0C0C12']]);
  return p;
}
function bulb() {
  const p = fresh();
  ell(p, 16, 10.5, 8.2, 9, BULB, { bias: 0.15 });
  for (let y = 17; y <= 20; y++) for (let x = 12; x <= 19; x++) p.set(x, y, BULB[x < 14 ? 1 : x > 17 ? 3 : 2]);   // neck
  stem(p, [[13.5, 16], [13.5, 11], [15, 9], [16.5, 11], [18, 9], [18.5, 11], [18.5, 16]], [BEAK[1], BEAK[1], BEAK[2], BEAK[3], BEAK[3]], 1);   // filament
  for (let y = 21; y <= 27; y++) for (let x = 12; x <= 19; x++) p.set(x, y, STEEL[y % 2 ? (x < 14 ? 1 : 2) : 3]);   // screw base
  for (let x = 14; x <= 17; x++) { p.set(x, 28, RUBBER[2]); p.set(x, 29, RUBBER[3]); }
  p.set(12, 6, BULB[0]); p.set(12, 7, BULB[0]); p.set(13, 5, BULB[0]);
  outline(p, [[[...BULB, ...BEAK], ...inkW(BULB)], [[...STEEL, ...RUBBER], ...ink(STEEL)]]);
  return p;
}
function book() {
  const p = fresh();
  box(p, 3, 3, 28, 22, NAVY);
  for (let y = 4; y <= 21; y++) { p.set(5, y, NAVY[3]); p.set(6, y, NAVY[1]); }                          // spine crease
  box(p, 10, 7, 25, 12, PAPER, { body: 1 });                                                              // title plate
  for (let x = 12; x <= 23; x++) p.set(x, 9, NAVY[3]); for (let x = 12; x <= 19; x++) p.set(x, 11, NAVY[2]);
  for (let y = 23; y <= 27; y++) for (let x = 4; x <= 27; x++) p.set(x, y, y === 27 ? NAVY[3] : PAPER[y % 2 ? 1 : 3]);   // pages
  outline(p, [[[...NAVY, ...PAPER], ...ink(NAVY)]]);
  return p;
}
function swing() {
  const p = fresh();
  for (let x = 1; x <= 30; x++) for (let y = 29; y <= 30; y++) p.set(x, y, LEAF[y === 29 ? 1 : 2]);       // grass
  box(p, 1, 1, 30, 3, WOOD); box(p, 1, 4, 3, 28, WOOD); box(p, 28, 4, 30, 28, WOOD);                     // frame
  seg(p, 9, 4, 14, 19, STEEL[3]); seg(p, 20, 4, 25, 19, STEEL[3]);                                         // ropes, mid-swing
  box(p, 12, 19, 27, 21, WOOD);                                                                           // seat
  outline(p, [[WOOD, ...inkW(WOOD)], [veined(LEAF), ...LEAF_INK], [STEEL, ...inkW(WOOD)]]);
  return p;
}
function pen() {
  const p = fresh();
  for (let i = 0; i <= 20; i++) { const x = 27 - i, y = 2 + i; for (let k = -1; k <= 1; k++) p.set(x + k, y + k * 0, NAVY[k < 0 ? 1 : k > 0 ? 3 : 2]); p.set(x, y + 1, NAVY[3]); }   // barrel
  seg(p, 27, 4, 22, 9, STEEL[1]);                                                                         // clip
  for (let i = 21; i <= 25; i++) { const x = 27 - i, y = 2 + i; p.set(x, y, STEEL[i === 25 ? 3 : 2]); p.set(x + 1, y, STEEL[1]); }   // nib
  outline(p, [[[...NAVY, ...STEEL], ...ink(NAVY)]]);
  return p;
}
function car() {
  const p = fresh();
  for (let x = 1; x <= 30; x++) for (let y = 28; y <= 29; y++) p.set(x, y, RUBBER[y === 28 ? 1 : 2]);    // road
  poly(p, [[9, 13], [12, 6], [24, 6], [27, 13]], (x, y) => y < 8 ? SHIRT[1] : SHIRT[2]);                // cabin
  for (const [x0, x1] of [[12, 17], [19, 24]]) for (let y = 8; y <= 12; y++) for (let x = x0 + (y < 10 ? 1 : 0); x <= x1 - (y < 10 && x1 > 20 ? 1 : 0); x++) p.set(x, y, ICE[(x + y) % 5 === 0 ? 0 : 2]);   // windows
  box(p, 3, 13, 29, 20, SHIRT);
  p.set(4, 15, BULB[1]); p.set(5, 15, BULB[1]); p.set(28, 15, RED[2]);
  const T3 = [RUBBER[1], RUBBER[1], RUBBER[2], RUBBER[3], RUBBER[3]], H3 = [STEEL[1], STEEL[1], STEEL[2], STEEL[3], STEEL[3]];
  for (const cx of [9, 23]) { ell(p, cx, 22, 3.8, 3.8, T3); ell(p, cx, 22, 1.6, 1.6, H3); }
  outline(p, [[[...SHIRT, ...ICE, BULB[1], RED[2]], ...ink(SHIRT)], [[...RUBBER, ...STEEL], '#1A1A22', '#0C0C12']]);
  return p;
}
function butter() {
  const p = fresh();
  ell(p, 16, 27, 13.5, 2.4, PAPER);                                                                       // dish
  poly(p, [[5, 14], [10, 11], [27, 11], [22, 14]], BUTTER[0]);
  box(p, 5, 14, 22, 24, BUTTER, { top: 1, left: 1, body: 2, right: 2, bottom: 3 });
  poly(p, [[22, 14], [27, 11], [27, 21], [22, 24]], BUTTER[3]);
  outline(p, [[BUTTER, ...inkW(BUTTER)], [PAPER, ...ink(STEEL)]]);
  return p;
}
function plank() {
  const p = fresh();
  box(p, 1, 14, 30, 25, WOOD);
  for (const [y, x0, x1] of [[17, 3, 12], [17, 16, 27], [20, 6, 20], [22, 2, 9], [22, 22, 29]]) for (let x = x0; x <= x1; x++) p.set(x, y, WOOD[3]);   // grain
  ell(p, 21, 19.5, 1.8, 1.2, [WOOD[3], WOOD[3], WOOD[4], WOOD[4], WOOD[4]]);                              // knot
  outline(p, [[WOOD, ...inkW(WOOD)]]);
  return p;
}
function shirt() {
  const p = fresh();
  poly(p, [[9, 4], [13, 3], [19, 3], [23, 4], [30.5, 10], [27, 15], [24, 13], [24, 27.5], [8, 27.5], [8, 13], [5, 15], [1.5, 10]], (x, y) => SHIRT[x < 8 || (x < 12 && y < 9) ? 1 : x > 23 ? 3 : 2]);
  poly(p, [[13, 3], [16, 7.5], [19, 3]], SHIRT[4]);                                                       // collar opening
  for (const y of [11, 16, 21]) { p.set(16, y, PAPER[0]); p.set(16, y + 1, PAPER[2]); }                  // buttons
  for (let y = 8; y <= 27; y++) p.set(15, y, SHIRT[3]);
  outline(p, [[[...SHIRT, ...PAPER], ...ink(SHIRT)]]);
  return p;
}
function bread() {
  const p = fresh();
  ell(p, 11, 10.5, 7, 5.5, CRUST); ell(p, 21, 10.5, 7, 5.5, CRUST);
  box(p, 4, 10, 28, 27, CRUST, { top: 2, left: 1, body: 2, right: 3, bottom: 3 });
  ell(p, 11, 11.5, 5, 3.8, CRUMB); ell(p, 21, 11.5, 5, 3.8, CRUMB);                                     // the slice face
  for (let y = 12; y <= 25; y++) for (let x = 6; x <= 26; x++) p.set(x, y, (x * 7 + y * 5) % 17 === 0 ? CRUMB[3] : CRUMB[y < 14 ? 1 : 2]);
  outline(p, [[[...CRUST, ...CRUMB], ...inkW(CRUST)]]);
  return p;
}
function pan() {
  const p = fresh();
  for (let x = 20; x <= 30; x++) for (let y = 17; y <= 19; y++) p.set(x, y, WOOD[y === 17 ? 1 : y === 19 ? 3 : 2]);   // handle
  ell(p, 10.5, 18.5, 9.6, 6.6, COAL, { rim: 0.1 });
  ell(p, 10.5, 17.2, 7.4, 4.2, COAL, { bias: -0.4 });                                                     // inside
  outline(p, [[COAL, '#1A1A22', '#0C0C12'], [WOOD, ...inkW(WOOD)]]);
  return p;
}
function milk() {
  const p = fresh();
  box(p, 12, 1, 19, 4, NAVY);                                                                            // cap
  for (let y = 5; y <= 10; y++) for (let x = 12 - Math.max(0, y - 8) * 2; x <= 19 + Math.max(0, y - 8) * 2; x++) p.set(x, y, PAPER[x < 14 ? 0 : x > 17 ? 2 : 1]);
  box(p, 7, 11, 24, 28, PAPER, { top: 1, left: 0, body: 1, right: 2, bottom: 3 });
  box(p, 9, 15, 22, 22, NAVY);                                                                           // label
  for (let x = 11; x <= 20; x++) p.set(x, 18, PAPER[0]);
  outline(p, [[[...PAPER, ...NAVY], ...ink(NAVY)]]);
  return p;
}
function paper() {
  const p = fresh();
  poly(p, [[6, 3], [21, 3], [26, 8], [26, 28], [6, 28]], (x, y) => PAPER[x < 8 ? 0 : 1]);
  poly(p, [[21, 3], [21, 8], [26, 8]], PAPER[3]);                                                         // folded corner
  for (const [y, x1] of [[11, 22], [14, 23], [17, 21], [20, 23], [23, 17]]) for (let x = 9; x <= x1; x++) p.set(x, y, PAPER[3]);
  outline(p, [[PAPER, ...ink(STEEL)]]);
  return p;
}
function sugar() {
  const p = fresh();
  ell(p, 16, 14.5, 11.5, 6.5, PAPER, { keep: (x, y) => y < 17 });                                       // the heap
  for (const [x, y] of [[11, 11], [17, 9], [21, 13], [14, 14]]) { p.set(x, y, PAPER[0]); p.set(x + 1, y, PAPER[3]); }   // crystals
  for (let y = 17; y <= 25; y++) { const w = 13 - Math.pow((y - 17) / 8, 2) * 6; for (let x = Math.round(16 - w); x <= Math.round(16 + w) - 1; x++) p.set(x, y, NAVY[y === 17 ? 1 : x < 9 ? 1 : x > 23 ? 3 : 2]); }   // bowl
  outline(p, [[[...PAPER, ...NAVY], ...ink(NAVY)]]);
  return p;
}
function house() {
  const p = fresh();
  poly(p, [[16, 1.5], [30.5, 14], [1.5, 14]], (x, y) => ROOF[(y % 3 === 0) ? 3 : x < 16 ? 1 : 2]);     // roof with tile rows
  box(p, 4, 15, 27, 27, WALL);
  box(p, 7, 18, 13, 23, ICE, { top: 0, left: 0, body: 2, right: 2, bottom: 2 });                          // window
  for (let y = 18; y <= 23; y++) p.set(10, y, WALL[3]); for (let x = 7; x <= 13; x++) p.set(x, 20, WALL[3]);
  box(p, 18, 18, 23, 27, WOOD);                                                                          // door
  p.set(22, 23, BULB[2]);
  outline(p, [[ROOF, ...inkW(ROOF)], [[...WALL, ...ICE, ...WOOD, BULB[2]], ...inkW(WOOD)]]);
  return p;
}
function eraser() {
  const p = fresh();
  poly(p, [[6, 16], [9, 14], [27, 14], [24, 16]], PINK2[0]);
  box(p, 6, 16, 13, 25, PINK2); box(p, 14, 16, 24, 25, NAVY);
  poly(p, [[24, 16], [27, 14], [27, 23], [24, 25]], NAVY[3]);
  outline(p, [[[...PINK2, ...NAVY], ...ink(NAVY)]]);
  return p;
}
function bottle() {
  const p = fresh();
  box(p, 13, 1, 18, 4, NAVY);
  for (let y = 5; y <= 11; y++) { const w = y < 9 ? 3 : 3 + (y - 8) * 2; for (let x = 16 - w; x <= 15 + w; x++) p.set(x, y, ICE[x < 16 - w + 2 ? 0 : x > 13 + w ? 3 : 2]); }
  box(p, 7, 12, 24, 28, ICE, { top: 2, left: 1, body: 2, right: 3, bottom: 3 });
  box(p, 7, 19, 24, 23, NAVY, { top: 1, left: 1, body: 2, right: 3, bottom: 3 });                          // label band
  for (let y = 13; y <= 18; y++) p.set(9, y, ICE[0]);
  outline(p, [[[...ICE, ...NAVY], ...ink(NAVY)]]);
  return p;
}
function sand() {
  const p = fresh();
  for (let y = 16; y <= 27; y++) { const w = 15 * Math.sqrt((y - 15) / 12); for (let x = Math.round(16 - w); x <= Math.round(16 + w) - 1; x++) p.set(x, y, SAND[x + y < 34 ? 1 : x - y > 4 ? 3 : 2]); }
  for (const [x, y] of [[10, 22], [18, 19], [22, 24], [14, 25], [26, 26]]) { p.set(x, y, SAND[3]); p.set(x + 1, y, SAND[3]); }
  outline(p, [[SAND, ...inkW(CAMEL)]]);
  return p;
}

// ---------- clean-up ----------
// Orphan pixels (no same-coloured pixel among the 8 around them) read as noise at this size. Each one takes the
// colour most of its neighbours have; pixels on the silhouette only take colours from other silhouette pixels so
// the outline stays closed. Details meant to stand alone (eye glints) are marked with keep().
const kept = new WeakMap();
export const keep = (p, x, y) => { if (!kept.has(p)) kept.set(p, new Set()); kept.get(p).add(y * N + x); };
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export function clean(p) {
  const K = kept.get(p) || new Set(), rim = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !p.get(x + a, y + b));
  for (let pass = 0; pass < 2; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = p.get(x, y); if (!c || K.has(y * N + x) || N8.some(([a, b]) => p.get(x + a, y + b) === c)) continue;
    const onRim = rim(x, y), votes = new Map();
    for (const [a, b] of N8) { const d = p.get(x + a, y + b); if (d && (!onRim || rim(x + a, y + b))) votes.set(d, (votes.get(d) || 0) + 1); }
    const best = [...votes].sort((m, n) => n[1] - m[1])[0]; if (best) p.set(x, y, best[0]);
  }
  return p;
}

// ---------- registry ----------
export const HD = { seed, sprout, tree, leafNet, leafPar, shrub, herb, flower, grain, millet, stalk, taproot, fibrous, cactus,
  frog, bird, fish, ant, camel, worm, tadpole, mosquito, larva, pupa, egg,
  magnet, magnifier, sun, star, cloud, moon, earth, planet, stone, rock, drop, flame, orange, carrot, waterGlass, beaker, thermo, nail, compass,
  ruler, glass, hand, sieve, iodine, ice, galaxy, coal, clip, wheel, bulb, book, swing, pen, car,
  butter, plank, shirt, bread, pan, milk, paper, sugar, house, eraser, bottle, sand };
// Idle motion on the stage (skin.css .idle-*): plants sway from the ground, objects bob, sky things drift or
// float, light sources pulse, the frog hops, the galaxy turns; heavy or rooted things rest.
const IDLE = {
  sway: 'sprout tree leafNet leafPar shrub herb flower grain millet stalk',
  rest: 'taproot fibrous stone rock house sand coal plank glass pan swing',
  float: 'moon earth planet fish tadpole mosquito',
  drift: 'cloud', pulse: 'sun star flame bulb', hop: 'frog', spin: 'galaxy'
};
for (const [m, names] of Object.entries(IDLE)) for (const n of names.split(' ')) HD[n].idle = m;
for (const n of Object.keys(HD)) HD[n].idle ||= 'bob';
const frames = new Map();
export const hasHD = n => !!HD[n];
export function hdFrames(n) {
  if (!frames.has(n)) { const f = HD[n](); frames.set(n, (Array.isArray(f) ? f : [f]).map(clean)); }
  return frames.get(n);
}
export const hdAnim = n => HD[n]?.anim || null;
