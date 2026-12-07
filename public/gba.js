// GBA-era pixel toolkit: colour ramps, a pixel buffer that works in Node and the browser,
// Scale2x sprite upscaling with 3-tone shading, and SVG / PNG output. All art drawn with it is original.

// ---------- colour ----------
// Four-step ramps: highlight, base, shade, deep. Highlights lean yellow, shades lean blue (GBA-era style).
export const RAMPS = {
  grass: ['#A0DC6C', '#7CC855', '#5AA544', '#3F8239'],
  tree: ['#9ADB62', '#62B44A', '#3F8C3C', '#2D6A33'],
  dirt: ['#F2DCA6', '#E3C283', '#C9A062', '#A57C45'],
  water: ['#B8E8FF', '#70C8F0', '#3890D0', '#205890'],
  sky: ['#D6F1FF', '#C2E9FF', '#AEE0FB', '#9CD7F6'],
  wood: ['#E0A868', '#C08048', '#985828', '#683818'],
  stone: ['#F0F3F6', '#D0D8E0', '#A8B0C0', '#707888'],
  sand: ['#FFF0B8', '#F8E0A0', '#E8C880', '#C8A060'],
  brick: ['#F8E8C8', '#E8C898', '#C89868', '#986838'],
  night: ['#384890', '#283070', '#1C2458', '#121840'],
  honey: ['#FFF1A8', '#FFC83D', '#E89B0C', '#B87508'],
  leaf: ['#C4F2B8', '#4CC26A', '#2E8A47', '#1F6B35'],
  berry: ['#FFC2CC', '#FF5C7A', '#C7334F', '#8E1F36'],
  sky2: ['#D2F1FF', '#5BC0EB', '#2E86B8', '#1F5E86'],
  plum: ['#D8C8FA', '#8A63D2', '#5E3FA8', '#402A78'],
  rock: ['#EEE8DA', '#CFC5AE', '#A3977E', '#7E735C']
};
export const INK = '#3B2316';

const h2r = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const r2h = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
function toHsl(hex) {
  const [r, g, b] = h2r(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (mx + mn) / 2;
  if (mx === mn) return [0, 0, L];
  const d = mx - mn, S = L > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [H * 60, S, L];
}
function fromHsl(H, S, L) {
  const h = (((H % 360) + 360) % 360) / 360;
  if (!S) return r2h([L * 255, L * 255, L * 255]);
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S, p = 2 * L - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return r2h([f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]);
}
const toward = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const memo = new Map();
const cached = (k, fn) => (memo.has(k) ? memo.get(k) : (memo.set(k, fn()), memo.get(k)));
export const lighten = hex => cached('l' + hex, () => { const [H, S, L] = toHsl(hex); return fromHsl(toward(H, 55, 0.25), Math.min(1, S * 1.02), Math.min(0.97, L + (1 - L) * 0.42)); });
export const darken = hex => cached('d' + hex, () => { const [H, S, L] = toHsl(hex); return fromHsl(toward(H, 250, 0.18), Math.min(1, S * 1.08 + 0.04), L * 0.72); });

// ---------- pixel buffer ----------
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.cells = Array.from({ length: h }, () => Array(w).fill(null)); }
  set(x, y, hex) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y][x] = hex; return this; }
  get(x, y) { return (this.cells[y | 0] || [])[x | 0] ?? null; }
  rect(x, y, w, h, hex) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, hex); return this; }
  // A shaded pixel ball lit from the top left: tree canopies, bushes, clouds, the sun, path stones.
  ball(cx, cy, r, ramp, outline = null) {
    for (let Y = -r - 1; Y <= r + 1; Y++) for (let X = -r - 1; X <= r + 1; X++) {
      const d = Math.hypot(X, Y);
      if (d > r + 0.3) continue;
      if (outline && d > r - 0.7) { this.set(cx + X, cy + Y, outline); continue; }
      const l = r ? (-X - Y) / r : 1;
      this.set(cx + X, cy + Y, l > 0.75 ? ramp[0] : l > -0.2 ? ramp[1] : l > -0.95 ? ramp[2] : ramp[3] ?? ramp[2]);
    }
    return this;
  }
  grid(rows, pal, x = 0, y = 0) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) this.set(x + i, y + j, pal[ch]); })); return this; }
}

// ---------- sprites ----------
// Scale2x (EPX): doubles a text grid and rounds its diagonals.
export function scale2x(rows) {
  const H = rows.length, W = rows[0].length, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '.' : rows[y][x]);
  const out = Array.from({ length: H * 2 }, () => Array(W * 2).fill('.'));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const B = at(x, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), Hh = at(x, y + 1);
    let e0 = E, e1 = E, e2 = E, e3 = E;
    if (B !== Hh && D !== F) { e0 = D === B ? D : E; e1 = B === F ? F : E; e2 = D === Hh ? D : E; e3 = Hh === F ? F : E; }
    out[2 * y][2 * x] = e0; out[2 * y][2 * x + 1] = e1; out[2 * y + 1][2 * x] = e2; out[2 * y + 1][2 * x + 1] = e3;
  }
  return out.map(r => r.join(''));
}
const isEdge = c => c === undefined || c === '.' || c === 'k' || c === 'K';
// 3-tone shading: a fill pixel touching outline or empty space above/left gets the highlight, below/right the shade.
export function shadeGrid(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const cells = rows.map((row, y) => [...row].map((c, x) => {
    if (c === '.') return null;
    const base = pal[c === 'K' ? 'k' : c];
    if (!base) return null;
    if (c === 'k' || c === 'K') return base;
    const up = isEdge(rows[y - 1]?.[x]) || isEdge(row[x - 1]), dn = isEdge(rows[y + 1]?.[x]) || isEdge(row[x + 1]);
    return up && !dn ? lighten(base) : dn && !up ? darken(base) : base;
  }));
  return { w, h, cells };
}

// ---------- output ----------
export function toSVG(cells, size = 24, cls = '') {
  const h = cells.length, w = cells[0].length, runs = new Map();  // one <path> per colour keeps the DOM small
  cells.forEach((row, y) => { let x = 0; while (x < w) { const c = row[x]; if (!c) { x++; continue; } let n = 1; while (row[x + n] === c) n++;
    runs.set(c, (runs.get(c) || '') + `M${x} ${y}h${n}v1h-${n}z`); x += n; } });
  let r = ''; for (const [c, d] of runs) r += `<path fill="${c}" d="${d}"/>`;
  return `<svg class="px ${cls}" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
export function toDataURL(pix) {
  const c = document.createElement('canvas'); c.width = pix.w; c.height = pix.h;
  const x = c.getContext('2d');
  pix.cells.forEach((row, j) => row.forEach((col, i) => { if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } }));
  return c.toDataURL('image/png');
}

// WCAG contrast ratio between two hex colours (1–21).
const relLum = hex => { const [r, g, b] = h2r(hex).map(v => v / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) { const [x, y] = [relLum(a), relLum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
