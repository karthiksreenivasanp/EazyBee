import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, allItems, edges, CONCEPTS, terms, bundle } from '../content/index.mjs';

const TYPES = new Set(['mcq', 'tf', 'fill', 'match', 'order', 'pic', 'ar', 'case']);
const SCENE_OPS = new Set(['in', 'out', 'move', 'scale', 'spin', 'label', 'say', 'glow', 'shake', 'swap', 'emit', 'arrow', 'line', 'orbit', 'attract', 'repel', 'grow', 'level', 'tap', 'tint', 'caption', 'sway', 'squash', 'fade']);

function checkQ(q, where) {
  assert.ok(TYPES.has(q.t), `${where}: bad type ${q.t}`);
  assert.ok(q.why && q.why.length > 5, `${where}: needs a why`);
  if (q.t === 'mcq' || q.t === 'pic') { assert.ok(q.o.length >= 2); assert.ok(Number.isInteger(q.a) && q.a < q.o.length, `${where}: answer index`); }
  if (q.t === 'tf') assert.equal(typeof q.a, 'boolean');
  if (q.t === 'fill') assert.ok(q.o.includes(q.a) && q.q.includes('___'), `${where}: fill`);
  if (q.t === 'match') assert.ok(q.pairs.length >= 3 && new Set(q.pairs.map(p => p[0])).size === q.pairs.length);
  if (q.t === 'order') assert.ok(q.steps.length >= 2);
  if (q.t === 'ar') assert.ok([0, 1, 2, 3].includes(q.a));
  if (q.t === 'case') q.parts.forEach(p => assert.ok(p.a < p.o.length));
}

test('12 chapters in order; Term 1 = Ch 1–6, Term 2 = Ch 7–12; term names have no "Half-yearly"', () => {
  assert.equal(chapters.length, 12);
  chapters.forEach((c, i) => { assert.equal(c.no, i + 1); assert.equal(c.term, c.no <= 6 ? 1 : 2); });
  assert.deepEqual(terms.map(t => t.n), ['Term 1', 'Term 2']);
  assert.ok(!JSON.stringify(terms).includes('Half'));
});

test('every lesson: concepts with 1–3 short teach lines, quick check, story, items mapped; one assignment', () => {
  for (const c of chapters) for (const s of c.sections) {
    assert.ok(s.concepts.length >= 1, `${s.id} has concepts`);
    assert.ok(s.assign, `${s.id} has an assignment`);
    for (const k of s.concepts) {
      assert.ok(k.id.startsWith(s.id + '.'), k.id);
      assert.ok(k.teach.length >= 1 && k.teach.length <= 3, `${k.id} teach length`);
      k.teach.forEach(l => assert.ok(l.split(/\s+/).length <= 30, `${k.id} line too long: ${l}`));
      assert.ok(k.quick && k.quick.a < k.quick.o.length && k.quick.why, `${k.id} quick`);
      assert.ok(k.story && k.story.bg && Array.isArray(k.story.beats), `${k.id} story`);
      for (const bt of k.story.beats) {
        assert.ok(SCENE_OPS.has(bt[1]), `${k.id} op ${bt[1]}`);
        assert.ok(bt[0] < k.teach.length, `${k.id} beat on missing line ${bt[0]}`);
        const ref = ['in', 'out', 'move', 'scale', 'spin', 'label', 'say', 'glow', 'shake', 'swap', 'orbit', 'grow', 'level', 'tap', 'tint', 'sway', 'squash', 'fade'].includes(bt[1]) ? [bt[2]] : ['attract', 'repel'].includes(bt[1]) ? [bt[2], bt[3]] : [];
        ref.forEach(id => assert.ok(k.story.cast[id], `${k.id}: beat uses unknown actor ${id}`));
      }
      for (const key of k.items) assert.ok(/^[qk]\d$/.test(key) && (key[0] === 'q' ? s.quiz : s.cards)[+key[1]], `${k.id} item ${key}`);
    }
    s.quiz.forEach((q, i) => checkQ(q, `${s.id}.q${i}`));
  }
});

test('knowledge graph: all edges point to real concepts, no prerequisite cycles', () => {
  const E = edges();
  const bad = E.filter(e => !e.ok);
  assert.deepEqual(bad, []);
  const pre = new Map(); for (const e of E.filter(e => e.kind === 'prereq')) { if (!pre.has(e.dst)) pre.set(e.dst, []); pre.get(e.dst).push(e.src); }
  const seen = new Map();
  const visit = (n, stack) => { if (stack.has(n)) throw new Error('cycle at ' + n); if (seen.get(n)) return; stack.add(n); (pre.get(n) || []).forEach(p => visit(p, stack)); stack.delete(n); seen.set(n, true); };
  Object.values(CONCEPTS).flat().forEach(k => visit(k.id, new Set()));
  const cross = E.filter(e => e.src.split('s')[0] !== e.dst.split('s')[0]);
  assert.ok(cross.length >= 15, `cross-chapter links: ${cross.length}`);
});

test('assignments are well-formed and gradable', () => {
  for (const c of chapters) for (const s of c.sections) {
    const a = s.assign;
    if (a.type === 'sort') { const bins = new Set(a.bins.map(b => b.id)); assert.ok(a.items.length >= 4); a.items.forEach(i => assert.ok(bins.has(i.bin), `${s.id} ${i.id}`)); assert.equal(new Set(a.items.map(i => i.id)).size, a.items.length); }
    else if (a.type === 'seq') assert.ok(a.items.length >= 3);
    else if (a.type === 'spot') { a.targets.forEach(t => assert.ok(a.scene.cast[t])); assert.ok(Object.keys(a.scene.cast).length > a.targets.length); }
    else if (a.type === 'label') a.targets.forEach(t => assert.ok(a.scene.cast[t.id]));
    else assert.fail('unknown assignment type ' + a.type);
    assert.ok(a.why);
  }
});

test('items: unique ids, every one tagged with a concept, boss items keep marks', () => {
  const items = allItems();
  assert.equal(new Set(items.map(i => i.id)).size, items.length);
  assert.deepEqual(items.filter(i => !i.concept).map(i => i.id), []);
  assert.ok(items.filter(i => i.kind === 'boss').every(i => i.marks >= 1));
  const b = bundle(1);
  assert.ok(JSON.stringify(b).length < 600000, 'bundle stays small');
});
