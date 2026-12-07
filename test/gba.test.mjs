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

test('toSVG merges a horizontal run into one rect', () => {
  const svg = toSVG([['#FF0000', '#FF0000']], 24);
  assert.equal((svg.match(/<rect/g) || []).length, 1);
  assert.match(svg, /width="2"/);
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.match(svg, /viewBox="0 0 2 1"/);
});
