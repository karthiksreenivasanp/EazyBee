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
