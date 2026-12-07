import test from 'node:test';
import assert from 'node:assert/strict';
import { RAMPS, contrast } from '../public/gba.js';
import { FRAMES, GLYPHS, frameURL, installSkin } from '../public/frames.js';
import { TILES, STONES, tilePix, stonePix } from '../public/tiles.js';

const INK = '#3B2316', CREAM = '#FFFDF6';
const fillOf = f => f.pal.p || f.pal.w;

test('every frame is a square grid that only uses its own palette', () => {
  const names = ['win', 'btn', 'honey', 'leaf', 'berry', 'sky', 'plum', 'wood', 'chip', 'honeychip', 'tile', 'ok', 'bad', 'dlg'];
  for (const n of names) {
    const f = FRAMES[n]; assert.ok(f, n);
    const size = n === 'dlg' ? 10 : 8;
    assert.equal(f.rows.length, size, n);
    assert.ok(f.rows.every(r => r.length === size), n);
    assert.ok(f.rows.join('').split('').every(c => c === '.' || f.pal[c]), n);
    assert.equal(f.pal.k, INK, n);
    assert.equal(f.slice, 3, n);
  }
});

test('frame URLs are SVG data URLs', () => {
  assert.ok(frameURL('win').startsWith('data:image/svg+xml,'));
  assert.ok(frameURL('cursor').startsWith('data:image/svg+xml,'));
  assert.equal(GLYPHS.cursor.rows.length, 8);
  assert.equal(GLYPHS.more.rows.length, 5);
});

test('text on every frame fill reaches 4.5:1', () => {
  for (const n of ['win', 'btn', 'honey', 'leaf', 'berry', 'sky', 'chip', 'tile', 'ok', 'bad', 'honeychip', 'dlg']) assert.ok(contrast(fillOf(FRAMES[n]), INK) >= 4.5, `${n} ${contrast(fillOf(FRAMES[n]), INK).toFixed(2)}`);
  for (const n of ['plum', 'wood']) assert.ok(contrast(fillOf(FRAMES[n]), CREAM) >= 4.5, `${n} ${contrast(fillOf(FRAMES[n]), CREAM).toFixed(2)}`);
});

test('screen tiles are 16×16 and fully painted', () => {
  for (const n of ['grass', 'wall', 'dots', 'notebook']) {
    assert.ok(TILES[n], n);
    const p = tilePix(n);
    assert.equal(p.w, 16); assert.equal(p.h, 16);
    assert.ok(p.cells.flat().every(c => c), n);
  }
});

test('path stones are 21×21 and use the matching ramp', () => {
  const ramp = { open: RAMPS.honey, done: RAMPS.leaf, locked: RAMPS.rock };
  for (const [n, r] of Object.entries(ramp)) {
    const p = stonePix(n);
    assert.equal(p.w, 21); assert.equal(p.h, 21);
    assert.ok(r.includes(p.get(10, 9)), `${n} centre ${p.get(10, 9)}`);
  }
  const boss = stonePix('boss');
  assert.ok(boss.cells.flat().filter(c => RAMPS.rock.includes(c)).length > 50);
  assert.ok(STONES.boss);
});

test('installSkin sets every frame, glyph, tile and stone variable', () => {
  const set = {};
  const n = installSkin({ style: { setProperty: (k, v) => { set[k] = v; } } }, { png: () => 'data:image/png;base64,AA' });
  assert.equal(n, 24);
  for (const k of ['--f-win', '--f-dlg', '--f-plum', '--g-cursor', '--g-more', '--t-grass', '--t-notebook', '--stone-open', '--stone-boss']) assert.match(set[k] || '', /^url\("data:image\//, k);
});

// ---------- Task 7: ten class backdrops ----------
import { BACKDROPS, HORIZON, GROUND, MOON, STARS, BOARD, backdropPix, edgeColors, layerKinds, layerPix } from '../public/tiles.js';
const NAMES = ['sky', 'class', 'lab', 'pond', 'desert', 'kitchen', 'farm', 'forest', 'night', 'space'];

test('every backdrop paints all 160×100 cells', () => {
  for (const n of NAMES) {
    assert.ok(BACKDROPS[n], n);
    const p = backdropPix(n);
    assert.equal(p.w, 160); assert.equal(p.h, 100);
    assert.equal(p.cells.flat().filter(c => !c).length, 0, n);
  }
});

test('each backdrop keeps the horizon its stories were written for', () => {
  assert.deepEqual(HORIZON, { sky: 72, class: 76, lab: 70, pond: 55, desert: 66, kitchen: 70, farm: 52, forest: 70, night: 75, space: null });
  for (const n of NAMES.filter(n => HORIZON[n] !== null)) {
    const p = backdropPix(n), h = HORIZON[n];
    for (const x of [40, 80, 120]) {
      assert.ok(GROUND[n].includes(p.get(x, h)), `${n} x${x} y${h} is ground: ${p.get(x, h)}`);
      assert.ok(!GROUND[n].includes(p.get(x, h - 1)), `${n} x${x} y${h - 1} is above ground: ${p.get(x, h - 1)}`);
    }
  }
});

test('night has its moon where the stories expect it, space has stars, class has its board', () => {
  const night = backdropPix('night');
  let moon = false; for (let y = 15; y <= 21; y++) for (let x = 128; x <= 134; x++) if (MOON.includes(night.get(x, y))) moon = true;
  assert.ok(moon);
  assert.ok(layerPix('space', 'stars', 0).cells.flat().filter(c => STARS.includes(c)).length >= 40, 'space stars live on their twinkle layer');
  assert.equal(backdropPix('class').get(80, 25), BOARD);
});

test('edge colours continue the top and bottom rows; unknown names fall back to sky', () => {
  const p = backdropPix('pond');
  assert.deepEqual(edgeColors('pond'), { top: p.get(4, 0), bottom: p.get(4, 99) });
  assert.equal(edgeColors('sky').bottom, backdropPix('sky').get(4, 99), 'sky letterbox continues the grass, not the centre path');
  assert.notEqual(edgeColors('sky').bottom, backdropPix('sky').get(80, 99));
  assert.deepEqual(backdropPix('nope').cells, backdropPix('sky').cells);
});

// ---------- story stage: nothing important hides behind scenery or the student's corner ----------
import { PROPS } from '../public/tiles.js';
import { CONCEPTS } from '../content/index.mjs';
const stories = Object.values(CONCEPTS).flatMap(v => Array.isArray(v) ? v : Object.values(v)).flatMap(x => x.concepts || [x]).filter(k => k?.story);
// every place an actor stands: where it starts and every 'move' target; its box is 12×12 sprite pixels × scale
const spots = k => Object.entries(k.story.cast).flatMap(([id, [art, x, y, sc = 3]]) =>
  [[x, y], ...k.story.beats.filter(b => b[1] === 'move' && b[2] === id).map(b => [b[3], b[4]])].map(([ax, ay]) => ({ art, x: ax, y: ay, h: 6 * sc })));

test('no story actor lands on a backdrop sun, moon, clock or planet', () => {
  const hits = [];
  for (const k of stories) for (const a of spots(k)) for (const [name, px, py, r] of PROPS[k.story.bg || 'sky'] || []) {
    const R = r + 5;  // rays and outline
    if (Math.abs(a.x - px) < a.h + R && Math.abs(a.y - py) < a.h + R) hits.push(`${k.id}: ${a.art} on the ${name}`);
  }
  assert.deepEqual(hits, []);
});

test("no story actor hides under the student's corner during a story", () => {
  // story mode puts the student's slot at the bottom right: board x > 134 and y > 89 on the 1 : 0.9 stage
  const hits = [];
  for (const k of stories) for (const a of spots(k)) if (a.x + a.h > 134 && a.y + a.h > 89) hits.push(`${k.id}: ${a.art}@${a.x},${a.y}`);
  assert.deepEqual(hits, []);
});

test("a backdrop's moving parts are on their own layers: clouds outdoors, glints on the pond, twinkling stars", () => {
  const count = p => p.cells.flat().filter(Boolean).length;
  assert.deepEqual(layerKinds('sky'), ['clouds']);
  assert.deepEqual(layerKinds('pond'), ['clouds', 'water']);
  assert.deepEqual(layerKinds('lab'), []);
  assert.ok(count(layerPix('sky', 'clouds', 0)) > 300);
  const a = layerPix('night', 'stars', 0), b = layerPix('night', 'stars', 1);
  assert.ok(count(a) > count(b) && count(b) > 20, 'the second frame dims some stars');
  assert.notDeepEqual(layerPix('pond', 'water', 0).cells, layerPix('pond', 'water', 1).cells);
});

