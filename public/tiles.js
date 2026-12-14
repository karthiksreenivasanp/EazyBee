// Original pixel tiles: quiet 16×16 screen backgrounds and the 21×21 stepping stones of the home path.
import { valleyURL } from './valley.js';
import { Pix, RAMPS, INK, toDataURL } from './gba.js';

const tufts = (p, at, base, shade, deep, hi) => at.forEach(([a, b]) => { p.set(a, b, shade); p.set(a + 2, b, shade); p.set(a + 1, b + 1, deep); p.set(a + 1, b - 1, hi); });

// Screen backgrounds: low contrast so text windows on top stay easy to read.
export const TILES = {
  grass: p => { p.rect(0, 0, 16, 16, '#A8DC88'); tufts(p, [[3, 4], [11, 2], [7, 10], [13, 12], [1, 13]], '#A8DC88', '#8CCB6E', '#76B85C', '#C4EAA6'); },
  wall: p => { p.rect(0, 0, 16, 16, '#FFF3D6'); [[5, 5], [6, 5], [7, 5], [8, 5], [3, 6], [10, 6], [2, 7], [11, 7], [2, 8], [11, 8], [3, 9], [10, 9], [5, 10], [6, 10], [7, 10], [8, 10]].forEach(([x, y]) => p.set(x + 1, y, '#F4DFB0')); },
  dots: p => { p.rect(0, 0, 16, 16, '#FFF8E8'); p.rect(3, 3, 2, 2, '#F4E6C6'); p.rect(11, 11, 2, 2, '#F4E6C6'); },
  notebook: p => { p.rect(0, 0, 16, 16, '#FFFDF6'); p.rect(0, 15, 16, 1, '#DCEAF5'); p.set(7, 7, '#F4ECDC'); }
};
export const tilePix = name => { const p = new Pix(16, 16); TILES[name](p); return p; };

// Path stones, lit from the top left; the boss node is a stone hive tower.
const stone = ramp => p => { p.rect(3, 18, 15, 2, '#C9B98F'); p.rect(5, 20, 11, 1, '#D8CBA6'); p.ball(10, 9, 8, ramp, INK); };
export const STONES = {
  open: stone(RAMPS.honey),
  done: stone(RAMPS.leaf),
  locked: stone(RAMPS.rock),
  boss: p => {
    p.rect(2, 19, 17, 2, '#C9B98F');
    [[8, 13], [6, 15], [5, 16], [4, 17], [3, 18], [3, 18], [3, 18], [4, 17]].forEach(([a, b], i) => {
      const y = 3 + i * 2;
      p.rect(a - 1, y - (i ? 0 : 1), b - a + 2, i ? 2 : 3, INK);
      p.rect(a, y, b - a, 2, i % 2 ? RAMPS.rock[2] : RAMPS.rock[1]);
      p.rect(a, y, 2, 1, RAMPS.rock[0]);
    });
    p.rect(3, 19, 15, 1, INK); p.rect(8, 13, 5, 7, INK); p.rect(9, 14, 3, 5, RAMPS.rock[3]);
  }
};
export const stonePix = name => { const p = new Pix(21, 21); STONES[name](p); return p; };

// ---------- class backdrops: 160×100 boards, one per story setting ----------
// Each keeps the horizon the stories were written for, so actors still stand where they were placed.
export const HORIZON = { sky: 72, class: 76, lab: 70, pond: 55, desert: 66, kitchen: 70, farm: 52, forest: 70, night: 75, space: null };
export const BOARD = '#2E5E4E';
export const MOON = ['#FFFBD0', '#FFF1A8', '#E8D27A'];
export const STARS = ['#FFFFFF', '#FFE07A'];
const FLOWERS = ['#FF7A8A', '#FFFFFF', '#FFE45C', '#FFF4B0'];
const FLOOR = ['#C98C52', '#B57A44', '#A0683A'];
const BENCH = ['#F2F5F8', '#C9CFD8', '#5B6070', '#9AA5B5', '#E2E8EE', '#CDD6DF', '#AEB8C4'];
const COUNTER = ['#D9A066', '#B07A45', '#8A5A30', '#C48A52', '#6B4423'];
const SOIL = ['#9A6A3C', '#7A5230', '#6FB84A', '#4E9A3A', '#B88A55'];
const FOREST_FLOOR = ['#4E9A48', '#3C8A3E', '#2E7D3A', '#226330', '#E5484D', '#FFFFFF'];
const NIGHT_GROUND = ['#2E5A47', '#24493A', '#1A3A2D', '#3A6B55'];
export const GROUND = {
  sky: [...RAMPS.grass, ...FLOWERS, ...RAMPS.dirt], class: FLOOR, lab: BENCH, pond: [...RAMPS.water, '#E8F8FF'],
  desert: [...RAMPS.sand], kitchen: COUNTER, farm: SOIL, forest: FOREST_FLOOR, night: NIGHT_GROUND, space: []
};

const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function bands(p, colors, y0, y1) { // banded sky with a dithered seam between bands
  const n = colors.length, h = (y1 - y0) / n;
  colors.forEach((c, i) => p.rect(0, Math.round(y0 + i * h), 160, Math.ceil(h) + 1, c));
  for (let i = 1; i < n; i++) { const y = Math.round(y0 + i * h); for (let x = i % 2; x < 160; x += 2) p.set(x, y, colors[i - 1]); }
}
function cloud(p, cx, cy) { const C = ['#FFFFFF', '#FFFFFF', '#E4F3FF', '#C8E4F8'], O = '#B6DAF2';
  p.ball(cx, cy, 6, C, O); p.ball(cx + 8, cy + 1, 5, C, O); p.ball(cx - 7, cy + 2, 4, C, O); p.rect(cx - 7, cy + 1, 15, 4, '#FFFFFF'); p.rect(cx - 8, cy + 5, 18, 1, '#E4F3FF'); p.rect(cx - 9, cy + 6, 20, 1, O); }
function sun(p, cx, cy, r = 7) { p.ball(cx, cy, r, ['#FFFBD0', '#FFE45C', '#FFC93B', '#F2A32A'], '#F2A32A'); for (const [a, b] of [[0, -r - 4], [0, r + 3], [-r - 4, 0], [r + 3, 0]]) p.rect(cx + a, cy + b, 2, 2, '#FFE45C'); }
function tree(p, cx, base, ramp = RAMPS.tree, ol = '#21502A') {
  const rand = rng(cx * 17 + base);
  // Broken tiers of leaves, forked trunk and exposed roots.
  p.rect(cx-3,base-16,7,16,'#4A2A10').rect(cx-2,base-14,3,13,'#A06838');
  p.rect(cx-5,base-2,11,2,'#4A2A10').rect(cx-3,base-3,3,2,'#C58A45');
  for (let i=0;i<7;i++) {
    p.rect(cx-i,base-7-i,2,3,'#784820').rect(cx+i,base-9-i,2,3,'#4A2A10');
  }
  for (const [dx,dy,w,h,tone] of [[0,15,13,6,2],[-7,19,8,6,1],[6,20,8,6,2],[-1,24,10,6,1],[1,28,6,4,0]]) {
    for (let j=-h;j<=h;j++) {
      const span = Math.round(w*(1-.68*(j/h)**2));
      for (let i=-span;i<=span;i++) {
        const edge = Math.abs(i)===span || Math.abs(j)===h;
        const fold = Math.floor(1.5*Math.sin(i*1.25+dy)+rand()*2);
        const shade = Math.max(0, Math.min(3, tone + Math.floor((j+fold+i*.28)/4)));
        const x = cx+dx+i, y = base-dy+j;
        p.set(x,y,edge ? ol : ramp[shade]);
        if (!edge && j<0 && rand()<.08) p.rect(x-1,y,2,1,ramp[0]);
      }
    }
  }
}
function hills(p, base, top, body, line, seed) { for (let x = 0; x < 160; x++) { const h = Math.round(7 + 5 * Math.sin(x / 13 + seed) + 3 * Math.sin(x / 5.3 + seed * 2)); for (let y = base - h; y < base; y++) p.set(x, y, y === base - h ? line : y < base - h + 3 ? top : body); } }
function grassField(p, y0, y1, seed) {
  const R = rng(seed), [hi, base, sh, deep] = RAMPS.grass; p.rect(0, y0, 160, y1 - y0, base); p.rect(0, y0, 160, 1, sh);
  for (let i = 0; i < 90; i++) { const x = (R() * 158) | 0, y = y0 + 3 + ((R() * (y1 - y0 - 4)) | 0); p.set(x, y, sh); p.set(x + 2, y, sh); p.set(x + 1, y + 1, deep); p.set(x + 1, y - 1, hi); }
  for (let i = 0; i < 14; i++) { const x = 4 + ((R() * 150) | 0), y = y0 + 5 + ((R() * (y1 - y0 - 8)) | 0), c = FLOWERS[i % 3]; p.set(x, y, c); p.set(x - 1, y + 1, c); p.set(x + 1, y + 1, c); p.set(x, y + 2, c); p.set(x, y + 1, FLOWERS[3]); }
}
function stars(p, n, seed, y1 = 100, frame = 0) { const R = rng(seed); for (let i = 0; i < n; i++) { const x = (R() * 160) | 0, y = (R() * y1) | 0, c = STARS[i % 5 === 0 ? 1 : 0]; if (frame && i % 3 === 0) continue; p.set(x, y, c); if (i % 7 === (frame ? 3 : 0)) { p.set(x - 1, y, c); p.set(x + 1, y, c); p.set(x, y - 1, c); p.set(x, y + 1, c); } } }
function jar(p, x, y, h, c) { p.rect(x - 1, y - h - 1, 7, h + 2, '#3A4A5C'); p.rect(x, y - h, 5, h, c); p.rect(x, y - h, 1, h - 1, '#FFFFFF'); p.rect(x + 1, y - h - 3, 3, 2, '#C9D6E2'); }
function windowBox(p, x, y, w, h) { p.rect(x, y, w, h, '#5B6E86'); p.rect(x + 2, y + 2, w - 4, h - 4, '#A8DCF8'); p.rect(x + 2, y + 2, w - 4, (h - 4) / 3 | 0, '#C9ECFF'); p.rect(x + (w / 2 | 0) - 1, y + 2, 2, h - 4, '#5B6E86'); p.rect(x + 2, y + (h / 2 | 0), w - 4, 2, '#5B6E86'); p.rect(x + 3, y + 3, 2, 5, '#FFFFFF'); p.rect(x - 2, y + h, w + 4, 3, '#8AA0B8'); }

// Discrete objects painted into a backdrop that a story actor must never land on: [name, x, y, radius].
// The sky has no sun of its own: many sky stories bring their own sun, star or moon to the top right.
export const PROPS = {
  class: [['clock', 13, 7, 5]], pond: [['sun', 30, 14, 6]], desert: [['sun', 128, 18, 8]], farm: [['sun', 136, 14, 6]],
  night: [['moon', 131, 18, 6]], space: [['planet', 126, 70, 9]]
};
const prop = (bg, name) => PROPS[bg].find(p => p[0] === name);

export const BACKDROPS = {
  sky(p) {
    bands(p, RAMPS.sky, 0, 72);
    hills(p, 72, '#9AD873', '#86C964', '#5FA653', 1.3);
    tree(p, 10, 72); tree(p, 22, 71); tree(p, 152, 72);
    grassField(p, 72, 100, 7);
    for (let y = 87; y < 100; y++) { const w = 26 + (y - 87) * 3, s = 80 - (w >> 1); for (let x = s; x < s + w; x++) p.set(x, y, (x + y) % 7 ? RAMPS.dirt[1] : RAMPS.dirt[2]); p.set(s - 1, y, RAMPS.dirt[3]); p.set(s + w, y, RAMPS.dirt[3]); p.set(s + 1, y, RAMPS.dirt[0]); }
  },
  class(p) {
    p.rect(0, 0, 160, 76, '#F3E1B8'); for (let x = 0; x < 160; x += 20) p.rect(x, 0, 1, 64, '#EAD3A2');
    p.rect(0, 64, 160, 9, '#E2C48C'); p.rect(0, 64, 160, 1, '#FFF1D2'); p.rect(0, 73, 160, 3, '#7A4A24');
    p.rect(26, 7, 108, 41, '#8A5A30'); p.rect(27, 8, 106, 39, '#A86B2C'); p.rect(29, 10, 102, 35, BOARD); p.rect(29, 10, 102, 1, '#3E7A66');
    for (const [x, y, w] of [[36, 16, 30], [36, 22, 44], [36, 28, 22]]) p.rect(x, y, w, 1, '#5E8E7E');
    p.rect(28, 46, 104, 3, '#8A5A30'); p.rect(40, 45, 6, 1, '#FFFFFF'); p.rect(50, 45, 4, 1, '#FFE07A');
    { const [, x, y, r] = prop('class', 'clock'); p.ball(x, y, r, ['#FFFFFF', '#FFFDF6', '#E6D9BC', '#C9B98F'], '#3B2316'); p.rect(x, y - r + 2, 1, r - 1, '#3B2316'); p.rect(x, y, r - 2, 1, '#3B2316'); }
    windowBox(p, 4, 14, 18, 26);
    for (let y = 76; y < 100; y++) p.rect(0, y, 160, 1, FLOOR[(y - 76) % 6 === 5 ? 2 : (y >> 2) % 2 ? 1 : 0]);
    for (let y = 76; y < 100; y += 6) for (let x = ((y / 6) % 2) * 20 + 6; x < 160; x += 40) p.rect(x, y, 1, 6, FLOOR[2]);
  },
  lab(p) {
    p.rect(0, 0, 160, 70, '#E6F1F6'); for (let y = 0; y < 70; y += 10) p.rect(0, y, 160, 1, '#D3E3EB'); for (let y = 0; y < 70; y += 10) for (let x = ((y / 10) % 2) * 10; x < 160; x += 20) p.rect(x, y, 1, 10, '#D3E3EB');
    windowBox(p, 104, 8, 44, 32);
    p.rect(12, 30, 60, 3, '#8A5A30'); p.rect(12, 33, 60, 1, '#5E3A1A'); [['#FF7A8A', 6], ['#5BC0EB', 9], ['#7CC855', 7], ['#FFC93B', 10], ['#B48CFF', 8], ['#5BC0EB', 6]].forEach(([c, h], i) => jar(p, 15 + i * 9, 30, h, c));
    p.rect(12, 52, 60, 3, '#8A5A30'); p.rect(12, 55, 60, 1, '#5E3A1A'); p.rect(18, 42, 16, 10, '#3A4A5C'); p.rect(19, 43, 14, 8, '#2E86B8'); p.rect(20, 44, 5, 2, '#9AD4F0'); p.rect(44, 44, 20, 8, '#3A4A5C'); p.rect(45, 45, 18, 6, '#F2DCA6');
    p.rect(0, 70, 160, 1, BENCH[0]); p.rect(0, 71, 160, 2, BENCH[1]); p.rect(0, 73, 160, 1, BENCH[2]);
    for (let y = 74; y < 100; y += 6) for (let x = 0; x < 160; x += 6) p.rect(x, y, 6, 6, ((x + y) / 6) % 2 ? BENCH[4] : BENCH[5]);
    p.rect(0, 74, 160, 1, BENCH[6]);
  },
  pond(p) {
    bands(p, ['#C9EEFF', '#B4E6FF', '#9EDCFF'], 0, 52); { const [, x, y, r] = prop('pond', 'sun'); sun(p, x, y, r); }
    hills(p, 52, '#9AD873', '#86C964', '#5FA653', 4.1); p.rect(0, 52, 160, 3, '#5FA653');
    for (const x of [8, 150]) tree(p, x, 52);
    const W = RAMPS.water;
    for (let y = 55; y < 100; y++) p.rect(0, y, 160, 1, y < 60 ? W[1] : y < 80 ? W[2] : W[3]); p.rect(0, 55, 160, 1, W[0]);
    for (const x of [3, 6, 152, 156]) { p.rect(x, 44, 1, 20, '#5A8A3A'); p.rect(x - 1, 44, 3, 4, '#8A5A30'); }
  },
  desert(p) {
    bands(p, ['#FFE9B8', '#FFDCA0', '#FFD58A', '#FFCB78'], 0, 66); { const [, x, y, r] = prop('desert', 'sun'); sun(p, x, y, r); }
    for (let x = 0; x < 160; x++) { const h = Math.round(6 + 4 * Math.sin(x / 17 + 1) + 2 * Math.sin(x / 6)); for (let y = 66 - h; y < 66; y++) p.set(x, y, y === 66 - h ? '#D9A85A' : y < 66 - h + 2 ? '#F2D08A' : '#E8C070'); }
    for (const [x, b] of [[16, 66], [146, 66]]) { p.rect(x - 2, b - 18, 5, 18, '#2E7D3A'); p.rect(x - 1, b - 18, 2, 17, '#4CBB5C'); p.rect(x - 7, b - 12, 4, 3, '#2E7D3A'); p.rect(x - 7, b - 16, 2, 4, '#2E7D3A'); p.rect(x + 4, b - 10, 4, 3, '#2E7D3A'); p.rect(x + 6, b - 14, 2, 4, '#2E7D3A'); }
    const S = RAMPS.sand; for (let y = 66; y < 100; y++) p.rect(0, y, 160, 1, y < 70 ? S[1] : S[(y >> 2) % 2 ? 1 : 2]); p.rect(0, 66, 160, 1, S[0]);
    const R = rng(5); for (let i = 0; i < 30; i++) { const x = (R() * 154) | 0, y = 72 + ((R() * 26) | 0); p.rect(x, y, 5, 1, S[3]); p.rect(x + 1, y - 1, 3, 1, S[0]); }
  },
  kitchen(p) {
    for (let y = 0; y < 70; y += 8) for (let x = 0; x < 160; x += 8) p.rect(x, y, 8, 8, ((x + y) / 8) % 2 ? '#FFFFFF' : '#E8F4FA');
    for (let y = 0; y < 70; y += 8) p.rect(0, y, 160, 1, '#D5E6EF');
    windowBox(p, 98, 8, 40, 30); p.rect(94, 6, 6, 38, '#FF8A9A'); p.rect(136, 6, 6, 38, '#FF8A9A'); p.rect(92, 5, 52, 2, '#8A5A30');
    p.rect(10, 34, 64, 3, '#8A5A30'); [['#FFC93B', 8], ['#FF7A8A', 6], ['#7CC855', 9], ['#F2DCA6', 7], ['#5BC0EB', 8]].forEach(([c, h], i) => jar(p, 14 + i * 12, 34, h, c));
    for (const x of [20, 34, 48]) { p.rect(x, 44, 1, 10, '#5B6070'); p.ball(x, 56, 3, ['#E6EEF4', '#C9CFD8', '#9AA5B5', '#5B6070'], '#3B2316'); }
    p.rect(0, 66, 160, 4, '#E3D2B6');
    p.rect(0, 70, 160, 2, COUNTER[0]); p.rect(0, 72, 160, 3, COUNTER[1]); p.rect(0, 75, 160, 1, COUNTER[4]);
    p.rect(0, 76, 160, 24, COUNTER[3]); for (let x = 6; x < 160; x += 38) { p.rect(x, 80, 30, 18, COUNTER[1]); p.rect(x + 1, 81, 28, 1, COUNTER[0]); p.rect(x + 13, 88, 4, 2, COUNTER[2]); }
  },
  farm(p) {
    bands(p, ['#C6ECFF', '#B4E4FF', '#A8E2FF'], 0, 40); { const [, x, y, r] = prop('farm', 'sun'); sun(p, x, y, r); }
    p.rect(0, 40, 160, 12, '#8FD06A'); for (let x = 0; x < 160; x += 4) p.set(x, 40, '#6FB84A');
    p.rect(18, 26, 26, 22, '#C7334F'); p.rect(20, 28, 22, 20, '#E5484D'); for (let i = 0; i < 14; i++) p.rect(17 + i, 25 - (i >> 1), 28 - 2 * i, 1, '#8A2A2A'); p.rect(27, 36, 8, 12, '#7A2E22'); p.rect(28, 37, 6, 1, '#FFFFFF');
    for (let x = 60; x < 160; x += 10) { p.rect(x, 44, 2, 8, '#B88A55'); } p.rect(60, 46, 100, 1, '#B88A55'); p.rect(60, 49, 100, 1, '#B88A55');
    p.rect(0, 51, 160, 1, '#5FA653');
    for (let y = 52; y < 100; y++) for (let x = 0; x < 160; x++) { const f = Math.floor((x + (y - 52) * 0.3) / 8); p.set(x, y, f % 2 ? SOIL[0] : SOIL[1]); }
    for (let y = 56; y < 100; y += 5) for (let x = 0; x < 160; x += 8) { const ox = x + Math.round((y - 52) * 0.3) % 8; p.set(ox, y, SOIL[2]); p.set(ox + 1, y - 1, SOIL[2]); p.set(ox - 1, y - 1, SOIL[3]); }
    p.rect(0, 52, 160, 1, SOIL[4]);
  },
  forest(p) {
    bands(p, ['#D6F2DA', '#C8ECCD', '#BDE6C3'], 0, 70);
    const far = ['#9ACFA0', '#86C08E', '#73B07C', '#5E9A68']; for (let x = 6; x < 160; x += 14) p.ball(x, 60 + (x % 3), 9, far, null);
    for (const [x, b] of [[8, 72], [26, 71], [136, 71], [154, 72], [118, 70]]) tree(p, x, b, RAMPS.tree, '#1E4A26');
    const F = FOREST_FLOOR; for (let y = 70; y < 100; y++) p.rect(0, y, 160, 1, y < 73 ? F[0] : y < 86 ? F[1] : F[2]);
    const R = rng(9); for (let i = 0; i < 60; i++) { const x = (R() * 158) | 0, y = 74 + ((R() * 24) | 0); p.set(x, y, F[3]); p.set(x + 1, y - 1, F[0]); }
    for (const [x, y] of [[44, 82], [112, 88], [70, 94]]) { p.rect(x - 2, y - 2, 5, 2, F[4]); p.set(x - 1, y - 2, F[5]); p.set(x + 1, y - 2, F[5]); p.rect(x, y, 1, 2, F[5]); }
  },
  night(p) {
    bands(p, ['#1A2260', '#1F2A6B', '#253276', '#2B3A80'], 0, 75);
    { const [, x, y, r] = prop('night', 'moon'); p.ball(x, y, r, MOON, '#C9B460'); p.ball(x + 2, y - 2, 2, [MOON[1], MOON[1], MOON[2], MOON[2]], null); }
    for (let x = 0; x < 160; x++) { const h = Math.round(8 + 5 * Math.sin(x / 15 + 2) + 2 * Math.sin(x / 5)); for (let y = 75 - h; y < 75; y++) p.set(x, y, y === 75 - h ? '#2A4A6A' : '#1C3150'); }
    for (const [x, b] of [[14, 75], [148, 75]]) tree(p, x, b, ['#2E5A6A', '#24485A', '#1C3A4A', '#142C38'], '#0E1E28');
    const G = NIGHT_GROUND; for (let y = 75; y < 100; y++) p.rect(0, y, 160, 1, y < 77 ? G[3] : y < 88 ? G[1] : G[2]); p.rect(0, 75, 160, 1, G[0]);
    const R = rng(4); for (let i = 0; i < 6; i++) { const x = 10 + ((R() * 140) | 0), y = 80 + ((R() * 15) | 0); p.set(x, y, '#FFE07A'); }
  },
  space(p) {
    p.rect(0, 0, 160, 100, '#0D1030');
    const R = rng(21); for (let i = 0; i < 140; i++) { const x = (R() * 160) | 0, y = (R() * 100) | 0; if ((x + y) % 3 === 0) p.set(x, y, '#1C2050'); }
    for (let i = 0; i < 40; i++) { const x = 20 + ((R() * 60) | 0), y = 50 + ((R() * 30) | 0); if ((x + y) % 2) p.set(x, y, '#2A2468'); }
    { const [, x, y, r] = prop('space', 'planet'); p.ball(x, y, r, RAMPS.plum, '#2A1A50'); p.rect(x - 14, y, 29, 1, '#FFE07A'); p.rect(x - 12, y + 1, 25, 1, '#E89B0C'); }
  }
};
export function backdropPix(name) { const p = new Pix(160, 100); (BACKDROPS[name] || BACKDROPS.sky)(p); return p; }
export function edgeColors(name) { const p = backdropPix(name); return { top: p.get(4, 0), bottom: p.get(4, 99) }; } // sampled at the side, away from centre paths
export function backdropURL(name) { return valleyURL(BACKDROPS[name] ? name : 'sky'); }

// The parts of a backdrop that move, painted on their own transparent layers: the clouds drift with the wind,
// the pond's light glints shimmer (two frames), stars twinkle (two frames). Indoor backdrops have none.
const glints = (p, frame) => { const R = rng(frame ? 12 : 11); for (let i = 0; i < 26; i++) { const x = (R() * 150) | 0, y = 59 + ((R() * 38) | 0); p.rect(x, y, 4 + ((R() * 6) | 0), 1, '#E8F8FF'); } };
const LAYERS = {
  sky: [['clouds', [p => { cloud(p, 32, 14); cloud(p, 92, 24); }]]],
  pond: [['clouds', [p => cloud(p, 120, 16)]], ['water', [p => glints(p, 0), p => glints(p, 1)]]],
  farm: [['clouds', [p => cloud(p, 48, 14)]]],
  night: [['stars', [p => stars(p, 46, 3, 60, 0), p => stars(p, 46, 3, 60, 1)]]],
  space: [['stars', [p => stars(p, 60, 17, 100, 0), p => stars(p, 60, 17, 100, 1)]]]
};
export const layerKinds = name => (LAYERS[name] || []).map(l => l[0]);
export const layerPix = (name, kind, frame) => { const p = new Pix(160, 100); LAYERS[name].find(l => l[0] === kind)[1][frame](p); return p; };
const layerUrls = new Map();
export function backdropLayers(name) {
  return (LAYERS[name] || []).map(([kind, frames]) => ({ kind, frames: frames.map((_, i) => { const k = `${name}|${kind}|${i}`; if (!layerUrls.has(k)) layerUrls.set(k, toDataURL(layerPix(name, kind, i))); return layerUrls.get(k); }) }));
}

