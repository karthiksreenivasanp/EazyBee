// Detailed 32×32 lesson art (public/hd.js): quality rules every sprite must meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HD, hdFrames, hasHD, hdAnim } from '../art/hd.mjs';
import { hdSVG, artHTML } from '../public/hdart.js';
import { HD_DATA } from '../public/hd-data.js';
import { encode } from '../scripts/build-hd.mjs';
import { artRows } from '../public/pixel.js';
import '../public/sprites2.js';

const PLANTS = ['seed', 'sprout', 'tree', 'leafNet', 'leafPar', 'shrub', 'herb', 'flower', 'grain', 'millet', 'stalk', 'taproot', 'fibrous', 'cactus'];
const ANIMALS = ['frog', 'bird', 'fish', 'ant', 'camel', 'worm', 'tadpole', 'mosquito', 'larva', 'pupa', 'egg'];
const THINGS = ['magnet', 'magnifier', 'sun', 'star', 'cloud', 'moon', 'earth', 'planet', 'stone', 'rock', 'drop', 'flame', 'orange', 'carrot', 'waterGlass', 'beaker', 'thermo', 'nail', 'compass'];
const MORE = ['ruler', 'glass', 'hand', 'sieve', 'iodine', 'ice', 'galaxy', 'coal', 'clip', 'wheel', 'bulb', 'book', 'swing', 'pen', 'car', 'butter', 'plank', 'shirt', 'bread', 'pan', 'milk', 'paper', 'sugar', 'house', 'eraser', 'bottle', 'sand'];
const MOVING = ['frog', 'bird', 'fish', 'ant', 'worm', 'tadpole', 'mosquito', 'larva'];
const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const painted = p => { const out = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (p.get(x, y)) out.push([x, y, p.get(x, y)]); return out; };
const bbox = pts => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + 1), Math.max(b[3], y + 1)], [99, 99, -1, -1]);
// orphans: pixels with no same-coloured pixel among their 8 neighbours (diagonal steps of a clean line are fine)
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const speckle = p => { let n = 0, s = 0; for (const [x, y, c] of painted(p)) { n++; if (!N8.some(([a, b]) => p.get(x + a, y + b) === c)) s++; } return s / n; };

test('the plant set is drawn in detail', () => {
  for (const n of PLANTS) assert.ok(hasHD(n), n);
});

test('the animal set is drawn in detail, and the living ones have an idle animation', () => {
  for (const n of ANIMALS) assert.ok(hasHD(n), n);
  for (const n of MOVING) { assert.ok(hdFrames(n).length >= 2, n); assert.ok(hdAnim(n), n); }
});

test('the lesson objects are drawn in detail', () => {
  for (const n of [...THINGS, ...MORE]) assert.ok(hasHD(n), n);
});

test('every detailed sprite is 32×32, closed by its outline, and uses at most 16 colours', () => {
  for (const n of Object.keys(HD)) {
    const frames = hdFrames(n), colours = new Set();
    for (const p of frames) {
      assert.equal(p.w, 32, n); assert.equal(p.h, 32, n);
      for (const [x, y, c] of painted(p)) { colours.add(c); if (x === 0 || y === 0 || x === 31 || y === 31) assert.ok(lum(c) < 0.12, `${n}: fill cut off at the canvas edge (${x},${y} ${c})`); }
    }
    assert.ok(colours.size <= 16, `${n}: ${colours.size} colours`);
  }
});

test('every detailed sprite keeps the footprint of its 12×12 original, so stories stay aligned', () => {
  for (const n of Object.keys(HD)) {
    const rows = artRows(n); assert.ok(rows, `${n} has no 12×12 original`);
    let o = [99, 99, -1, -1]; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') o = [Math.min(o[0], x), Math.min(o[1], y), Math.max(o[2], x + 1), Math.max(o[3], y + 1)]; }));
    const want = o.map(v => v * 32 / 12), got = bbox(painted(hdFrames(n)[0]));
    got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= 3.5, `${n}: edge ${['left', 'top', 'right', 'bottom'][i]} at ${v}, original at ${want[i].toFixed(1)}`));
  }
});

test('detailed sprites are clean clusters, not noise (under 4 % orphan pixels)', () => {
  for (const n of Object.keys(HD)) for (const p of hdFrames(n)) assert.ok(speckle(p) < 0.04, `${n}: ${(speckle(p) * 100).toFixed(1)} %`);
});

test('animation frames are the same object, slightly moved', () => {
  for (const n of Object.keys(HD)) {
    const f = hdFrames(n); if (f.length < 2) continue;
    for (const p of f.slice(1)) {
      let d = 0; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (p.get(x, y) !== f[0].get(x, y)) d++;
      assert.ok(d > 0 && d < 32 * 32 * 0.3, `${n}: ${d} pixels change`);
    }
  }
});

test('hdSVG draws a frame as crisp pixels at the asked size', () => {
  const svg = hdSVG('tree', 48);
  assert.match(svg, /viewBox="0 0 32 32"/); assert.match(svg, /width="48"/); assert.match(svg, /crispEdges/);
});

test('every detailed sprite has an idle motion, so a scene never stands still', () => {
  const MOTIONS = ['sway', 'bob', 'float', 'drift', 'pulse', 'hop', 'spin', 'rest'];
  for (const n of Object.keys(HD)) assert.ok(MOTIONS.includes(HD[n].idle), `${n}: ${HD[n].idle}`);
  for (const n of ['tree', 'flower', 'grain']) assert.equal(HD[n].idle, 'sway', n);
  assert.equal(HD.frog.idle, 'hop'); assert.equal(HD.cloud.idle, 'drift'); assert.equal(HD.sun.idle, 'pulse');
});

test('the galaxy is a glowing spiral disk, brightest at its core', () => {
  const p = hdFrames('galaxy')[0], pts = painted(p), lum2 = (x, y) => lum(p.get(x, y) || '#000000');
  assert.ok(pts.length >= 380, `${pts.length} pixels painted`);
  const core = lum2(16, 16), rim = Math.max(lum2(4, 16), lum2(28, 16));
  assert.ok(core > 0.7 && core > rim * 2, `core ${core.toFixed(2)} rim ${rim.toFixed(2)}`);
});

test('the shipped sprite data is up to date with the drawings (run npm run art)', () => {
  assert.deepEqual(HD_DATA, JSON.parse(JSON.stringify(encode())));
});

test('artHTML stacks animation frames and falls back to the 24×24 icon', () => {
  assert.equal((artHTML('frog', 48).match(/<svg/g) || []).length, 2);
  assert.match(artHTML('frog', 48), /class="hd-anim hd-blink"/);
  assert.equal((artHTML('frog', 48, { animate: false }).match(/<svg/g) || []).length, 1);
  assert.match(artHTML('lock', 24), /viewBox="0 0 24 24"/);
});
