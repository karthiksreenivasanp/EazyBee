// The stage's environment model (public/env.js): where each actor really is in its backdrop, what kind of thing
// it is, and so how it should sit and move. Cases come from real lesson stories.
import test from 'node:test';
import assert from 'node:assert/strict';
import { kindOf, facing, place, SURFACES } from '../public/env.js';

test('every lesson picture is a known kind of thing', () => {
  const cases = { tree: 'plant', sprout: 'plant', flower: 'plant', frog: 'hopper', ant: 'crawler', worm: 'crawler', larva: 'crawler',
    fish: 'swimmer', tadpole: 'swimmer', bird: 'flyer', mosquito: 'flyer', 'bee:pip': 'flyer', sun: 'skybody', moon: 'skybody', galaxy: 'skybody',
    cloud: 'skybody', flame: 'light', bulb: 'light', magnet: 'object', beaker: 'object', egg: 'object', camel: 'walker' };
  for (const [a, k] of Object.entries(cases)) assert.equal(kindOf(a), k, a);
  assert.equal(facing('fish'), 'left'); assert.equal(facing('worm'), 'right');
});

test('in the pond: fish swim under water, the frog sits in it, the mosquito flies above', () => {
  const fish = place('pond', 'fish', 50, 80, 2), frog = place('pond', 'frog', 120, 70, 3), mos = place('pond', 'mosquito', 132, 40, 2), egg = place('pond', 'egg', 30, 84, 2);
  assert.equal(fish.env, 'underwater'); assert.equal(fish.behaviour, 'swim'); assert.equal(fish.shadowY, null); assert.equal(fish.waterY, SURFACES.pond.water);
  assert.equal(frog.env, 'surface'); assert.equal(frog.behaviour, 'paddle'); assert.equal(frog.waterY, SURFACES.pond.water);
  assert.equal(mos.env, 'air'); assert.equal(mos.behaviour, 'fly');
  assert.equal(egg.env, 'underwater'); assert.equal(egg.behaviour, 'drift');
});

test('outdoors: plants stand on the ground and sway, with a shadow at their foot; the sun glows in the sky', () => {
  const tree = place('sky', 'tree', 112, 52, 4), sun = place('sky', 'sun', 130, 18, 2), frog = place('sky', 'frog', 66, 76, 3);
  assert.equal(tree.env, 'ground'); assert.equal(tree.behaviour, 'sway'); assert.ok(tree.shadowY >= 72 && tree.shadowY <= 77, tree.shadowY);
  assert.equal(sun.env, 'air'); assert.equal(sun.behaviour, 'glow'); assert.equal(sun.shadowY, null);
  assert.equal(frog.behaviour, 'hop'); assert.ok(frog.shadowY > 72);
});

test('indoors: things on the bench or counter rest with a shadow; things held up in front of the wall hover over the surface below', () => {
  const beaker = place('lab', 'beaker', 50, 60, 3), magnet = place('lab', 'magnet', 100, 50, 2), grain = place('kitchen', 'grain', 40, 60, 2), shelf = place('lab', 'beaker', 40, 44, 1);
  assert.equal(beaker.behaviour, 'rest'); assert.ok(Math.abs(beaker.shadowY - 75) <= 2, beaker.shadowY);
  assert.equal(magnet.env, 'wall'); assert.equal(magnet.behaviour, 'hover'); assert.equal(magnet.shadowY, SURFACES.lab.bench);
  assert.equal(grain.env, 'surface'); assert.equal(grain.behaviour, 'rest');
  assert.equal(shelf.env, 'surface'); assert.equal(shelf.shadowY, 52, 'a small jar near the lower shelf sits on it');
});

test('in space nothing has a shadow; planets float and the galaxy turns', () => {
  const e = place('space', 'earth', 70, 50, 2), g = place('night', 'galaxy', 80, 50, 5);
  assert.equal(e.env, 'space'); assert.equal(e.shadowY, null); assert.equal(e.behaviour, 'float');
  assert.equal(g.behaviour, 'spin');
});

test('clothes drying outdoors hang from a line and a kite flutters on the wind; neither throws a shadow', () => {
  const spread = place('sky', 'shirt', 50, 46, 3), folded = place('sky', 'shirt', 110, 56, 2), kite = place('sky', 'kite', 124, 30, 2), indoors = place('class', 'shirt', 60, 66, 3);
  assert.equal(spread.behaviour, 'hang'); assert.equal(spread.shadowY, null); assert.ok(spread.lineY < spread.head + 2, 'the line runs across the top of the shirt');
  assert.equal(folded.behaviour, 'hang');
  assert.equal(kite.behaviour, 'flutter'); assert.equal(kite.shadowY, null);
  assert.equal(indoors.behaviour, 'rest');
});

test('in every lesson story, animals and plants are where they live: fish under water, land animals on land, nothing living floats', async () => {
  const { bundle } = await import('../content/index.mjs');
  const wrong = [];
  for (const ch of bundle(0).chapters) for (const s of ch.sections) for (const k of s.concepts) if (k.story) for (const [id, [art, x, y, sc = 3]] of Object.entries(k.story.cast)) {
    const P = place(k.story.bg, art, x, y, sc);
    if ((P.kind === 'swimmer' && P.env !== 'underwater') || (P.kind === 'walker' && P.env !== 'ground') || (['hopper', 'crawler'].includes(P.kind) && P.env === 'air')) wrong.push(`${k.id} ${id}:${art} ${P.env}`);
  }
  assert.deepEqual(wrong, []);
  assert.equal(place('sky', 'leafNet', 108, 30, 1).behaviour, 'flutter', 'a leaf in the air flutters down');
});

test('a bird in the crown of a tree perches on it; one away from trees flies', () => {
  const tree = { art: 'tree', x: 50, y: 48, scale: 5 };
  const perched = place('forest', 'bird', 60, 26, 2, [tree]), away = place('sky', 'bird', 70, 30, 2, [{ art: 'tree', x: 30, y: 50, scale: 4 }]);
  assert.equal(perched.env, 'perch'); assert.equal(perched.behaviour, 'perch'); assert.equal(perched.shadowY, null);
  assert.equal(away.env, 'air'); assert.equal(away.behaviour, 'fly');
  assert.equal(place('forest', 'mosquito', 60, 26, 2, [tree]).behaviour, 'fly', 'insects keep flying');
});
