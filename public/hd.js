// Detailed 32×32 lesson art. Original sprites drawn in code: light from the top left, 5-tone hue-shifted
// ramps, a two-tone outline (darker on the shadow side), at most 16 colours each, and the same footprint as
// the 12×12 sprite they replace so every story keeps its layout. Animated sprites list extra frames.
import { Pix, lighten, darken, toSVG } from './gba.js';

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
  for (let x = 1; x < 31; x++) for (let y = 29; y <= 30; y++) p.set(x, y, SAND[y === 29 ? 1 : 2]);           // sand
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
  frog, bird, fish, ant, camel, worm, tadpole, mosquito, larva, pupa, egg };
const frames = new Map();
export const hasHD = n => !!HD[n];
export function hdFrames(n) {
  if (!frames.has(n)) { const f = HD[n](); frames.set(n, (Array.isArray(f) ? f : [f]).map(clean)); }
  return frames.get(n);
}
export const hdAnim = n => HD[n]?.anim || null;
const svgs = new Map();
export function hdSVG(n, size = 48, frame = 0, cls = '') {
  const k = `${n}|${size}|${frame}|${cls}`;
  if (!svgs.has(k)) svgs.set(k, toSVG(hdFrames(n)[frame].cells, size, cls));
  return svgs.get(k);
}
