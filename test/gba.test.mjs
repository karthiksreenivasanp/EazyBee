import test from 'node:test';
import assert from 'node:assert/strict';
import { RAMPS, lighten, darken, Pix, scale2x, shadeGrid, toSVG } from '../public/gba.js';

const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('scale2x doubles each side', () => {
  const out = scale2x(['ab', 'cd']);
  assert.equal(out.length, 4);
  assert.ok(out.every(r => r.length === 4));
});

test('scale2x keeps a plus shape a plus shape', () => {
  const out = scale2x(['.k.', 'kkk', '.k.']);
  assert.deepEqual(out, ['..kk..', '.kkkk.', 'kkkkkk', 'kkkkkk', '.kkkk.', '..kk..']);
});

test('shadeGrid lights the top-left edge and shades the bottom-right edge', () => {
  const pal = { y: '#FFC531', k: '#2B1D0E' };
  const { w, h, cells } = shadeGrid(scale2x(['.yy.', '.yy.']), pal);
  assert.equal(w, 8); assert.equal(h, 4);
  // Scale2x rounds the block's corners, so test the pixels just inside them
  assert.equal(cells[0][2], null);
  assert.equal(cells[0][3], lighten('#FFC531'));
  assert.equal(cells[3][4], darken('#FFC531'));
});

test('shadeGrid never recolours the outline', () => {
  const { cells } = shadeGrid(['kkk', 'kyk', 'kkk'], { y: '#FFC531', k: '#2B1D0E' });
  assert.equal(cells[0][0], '#2B1D0E');
  assert.equal(cells[1][0], '#2B1D0E');
});

test('lighten is lighter and darken is darker', () => {
  assert.ok(lum(lighten('#4CC26A')) > lum('#4CC26A'));
  assert.ok(lum(darken('#4CC26A')) < lum('#4CC26A'));
});

test('every ramp runs from light to dark', () => {
  for (const [name, ramp] of Object.entries(RAMPS)) {
    assert.equal(ramp.length, 4, name);
    assert.ok(lum(ramp[0]) > lum(ramp[1]) && lum(ramp[1]) > lum(ramp[2]) && lum(ramp[2]) > lum(ramp[3]), name);
  }
  for (const k of ['grass', 'tree', 'dirt', 'water', 'sky', 'wood', 'stone', 'sand', 'brick', 'night', 'honey', 'leaf', 'berry', 'sky2', 'plum', 'rock']) assert.ok(RAMPS[k], k);
});

test('Pix.ball fills the centre from the ramp and rings it with the outline', () => {
  const p = new Pix(4, 4);
  p.ball(2, 2, 1, RAMPS.honey, '#3B2316');
  assert.ok(RAMPS.honey.includes(p.get(2, 2)));
  assert.equal(p.get(2, 1), '#3B2316');
  assert.equal(p.get(0, 0), null);
});

test('Pix.rect and Pix.grid paint cells', () => {
  const p = new Pix(3, 3);
  p.rect(0, 0, 2, 1, '#111111');
  p.grid(['.a', 'a.'], { a: '#222222' }, 1, 1);
  assert.equal(p.get(1, 0), '#111111');
  assert.equal(p.get(2, 1), '#222222');
  assert.equal(p.get(1, 1), null);
  assert.equal(p.get(9, 9), null);
});

// Reads the cells back out of toSVG's markup: each path is one colour, each `Mx yhNv1h-Nz` one run.
const cellsOf = (svg, w, h) => {
  const g = Array.from({ length: h }, () => Array(w).fill(null));
  for (const [, fill, d] of svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g))
    for (const [, x, y, n] of d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +n; i++) g[+y][+x + i] = fill;
  return g;
};

test('toSVG draws one path per colour and keeps every cell', () => {
  const cells = [['#FF0000', '#FF0000', null, '#00FF00'], [null, '#00FF00', '#00FF00', '#FF0000']];
  const svg = toSVG(cells, 24);
  assert.equal((svg.match(/<path/g) || []).length, 2);
  assert.equal((svg.match(/<rect/g) || []).length, 0);
  assert.deepEqual(cellsOf(svg, 4, 2), cells);
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.match(svg, /viewBox="0 0 4 2"/);
});


// ---------- Task 2: px() renders shaded 24×24 sprites ----------
import { px, addArt24 } from '../public/pixel.js';

test('px upgrades 12×12 art to a 24×24 sprite', () => {
  assert.match(px('bulb'), /viewBox="0 0 24 24"/);
});

test('px keeps 12×12 art when flat (costumes on the bee)', () => {
  assert.match(px('bulb', 48, '', { flat: true }), /viewBox="0 0 12 12"/);
});

test('px uses a hand-drawn 24×24 override when one is registered', () => {
  const rows = Array.from({ length: 24 }, (_, y) => (y === 0 ? 'k'.repeat(24) : '.'.repeat(24)));
  addArt24({ magnet: rows });
  const cells = rows.map(r => [...r].map(c => (c === 'k' ? '#2B1D0E' : null)));
  assert.equal(px('magnet', 40, 'x'), toSVG(cells, 40, 'x'));
});

test('px falls back to the star for unknown art and caches its output', () => {
  assert.equal(px('no-such-art', 30), px('star', 30));
  assert.equal(px('bulb', 30), px('bulb', 30));
});
test('a shaded sprite stays small: at most 16 elements', () => {
  const svg = px('honey', 34);
  assert.ok((svg.match(/<(path|rect)/g) || []).length <= 16, svg.length);
});

// Sprite audit (Task 9): automatic shading breaks one-pixel diagonals into single-pixel colour speckle (about a
// quarter of their pixels); check, cross and worm read worse than their 12×12 originals, so they get hand-drawn
// 24×24 art. Speckle = a painted pixel with no same-coloured pixel beside it.
import '../public/sprites2.js';
const speckle = g => { let p = 0, s = 0;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const c = g[y][x]; if (!c) continue; p++;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] === c)) s++; }
  return s / p; };
test('check, cross and worm are drawn clean at 24×24 (under 5% speckle)', () => {
  for (const name of ['check', 'cross', 'worm']) assert.ok(speckle(cellsOf(px(name, 48), 24, 24)) < 0.05, name);
});
