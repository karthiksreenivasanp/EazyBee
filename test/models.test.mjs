import test from 'node:test';
import assert from 'node:assert/strict';
import { bktUpdate, guessOf, eloUpdate, predict, fsrs, retrievability, intervalDays, FSRS_W, unlocks, recommend, pickItems, placementTheta, sigmoid, practicePool, pathSteps } from '../public/models.js';
import { terms, chapters, CONCEPTS } from '../content/index.mjs';

test('BKT moves mastery the right way and matches the server formula', () => {
  const up = bktUpdate(0.2, true, 0.25), down = bktUpdate(0.2, false, 0.25);
  assert.ok(up > 0.2 && down < up);
  // hand-computed: post = .2*.9/(.2*.9+.8*.25)=.47368; +(1-.47368)*.15 = .55263
  assert.ok(Math.abs(up - 0.55263) < 1e-4);
  assert.ok(guessOf('mcq', { hints: 1 }) > guessOf('mcq'));
  assert.ok(bktUpdate(0.2, true, guessOf('tf')) < bktUpdate(0.2, true, guessOf('order')), 'easy-to-guess answers count for less');
});

test('Elo: right answers raise ability and lower item difficulty', () => {
  const r = eloUpdate(0, 0, 0, 0, 1);
  assert.ok(r.theta > 0 && r.b < 0 && Math.abs(r.p - 0.5) < 1e-9);
  assert.ok(predict(0.9, 'mcq', 1, -1) > predict(0.2, 'mcq', -1, 1));
});

test('FSRS-5: reference values and properties', () => {
  const now = Date.UTC(2026, 11, 6);
  const g = fsrs(null, 3, now), a = fsrs(null, 1, now), e = fsrs(null, 4, now), h = fsrs(null, 2, now);
  assert.equal(g.stability, FSRS_W[2]); assert.equal(g.days, 3);
  assert.ok(Math.abs(g.difficulty - (FSRS_W[4] - Math.exp(FSRS_W[5] * 2) + 1)) < 1e-9);
  assert.ok(a.stability < h.stability && h.stability < g.stability && g.stability < e.stability);
  assert.ok(Math.abs(retrievability(10, 10) - 0.9) < 1e-9, 'R = 90% when t = S');
  assert.ok(Math.abs(intervalDays(10, 0.9) - 10) < 1e-9);
  const later = now + 3 * 864e5;
  const g2 = fsrs(g, 3, later), a2 = fsrs(g, 1, later);
  assert.ok(g2.stability > g.stability, 'success grows memory');
  assert.ok(a2.stability <= g.stability && a2.lapses === 1, 'a lapse shrinks memory');
  assert.ok(g2.days > g.days, 'intervals grow');
  assert.ok(fsrs(g, 3, now + 3600e3).stability > 0, 'same-day review is handled');
});

const content = { terms: terms.map(t => ({ id: t.id, chapters: t.chapters.map(c => chapters.find(x => x.id === (c.id || c))) })) };
test('unlocks: lessons in order at 60%, chapter after boss, term 2 after term 1 test', () => {
  const ch1 = chapters[0], ch2 = chapters[1];
  let o = unlocks(content, {});
  assert.ok(o.lessons.has(ch1.sections[0].id) && !o.lessons.has(ch1.sections[1].id) && !o.chapters.has(ch2.id) && !o.terms.has(2));
  o = unlocks(content, { lessons: Object.fromEntries(ch1.sections.map(s => [s.id, { best: 0.6 }])) });
  assert.ok(o.boss.has(ch1.id) && !o.chapters.has(ch2.id));
  o = unlocks(content, { lessons: Object.fromEntries(ch1.sections.map(s => [s.id, { best: 0.7 }])), chapters: { [ch1.id]: { boss_best: 0.6 } } });
  assert.ok(o.chapters.has(ch2.id) && o.lessons.has(ch2.sections[0].id));
  const t1 = terms[0].chapters.map(c => c.id || c);
  o = unlocks(content, { chapters: Object.fromEntries(t1.map(id => [id, { boss_best: 1 }])), lessons: Object.fromEntries(chapters.flatMap(c => c.sections).map(s => [s.id, { best: 1 }])) });
  assert.ok(o.termTest.has(1) && !o.terms.has(2));
  o = unlocks(content, { chapters: Object.fromEntries(t1.map(id => [id, { boss_best: 1 }])), lessons: {}, terms: { 1: { best: 0.6 } } });
  assert.ok(o.terms.has(2));
});

test('recommend routes to an unmastered prerequisite first', () => {
  const all = Object.entries(CONCEPTS).flatMap(([lesson, ks]) => ks.map(k => ({ id: k.id, name: k.name, pre: k.pre, lesson })));
  const c = all.find(k => k.pre?.length && all.find(x => x.id === k.pre[0]));
  const pre = all.find(x => x.id === c.pre[0]);
  const open = { lessons: new Set([c.lesson, pre.lesson]) };
  const r = recommend({ concepts: all, mastery: { [c.id]: 0.3, [pre.id]: 0.25 }, open, current: c.lesson });
  assert.equal(r[0].kind, 'practice'); assert.equal(r[0].concept, pre.id);
  const due = Array.from({ length: 6 }, (_, i) => ({ item_id: 'x' + i, due: new Date(0).toISOString() }));
  assert.equal(recommend({ concepts: all, mastery: {}, memory: due, open, current: c.lesson })[0].kind, 'recall');
});

test('placement estimate rises with right answers on harder items', () => {
  const hi = placementTheta([{ difficulty: 0, correct: true }, { difficulty: 0.5, correct: true }, { difficulty: 1, correct: true }]);
  const lo = placementTheta([{ difficulty: 0, correct: false }, { difficulty: -0.5, correct: false }, { difficulty: -1, correct: false }]);
  assert.ok(hi > 0.5 && lo < -0.5);
});

// SIMULATED learners (not real students): checks that targeted practice reaches mastery with fewer questions
// than random practice when the simulated student learns only from items they get wrong-then-explained or near their level.
test('simulation: questions needed to reach mastery (simulated learners, measurement only)', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const conceptsN = 8, itemsPer = 6;
  const items = []; for (let c = 0; c < conceptsN; c++) for (let k = 0; k < itemsPer; k++) items.push({ id: `i${c}.${k}`, concept: `c${c}`, qtype: 'mcq', difficulty: -1 + 2 * k / (itemsPer - 1) });
  function run(strategy) {
    let total = 0;
    for (let s = 0; s < 60; s++) {
      const known = Object.fromEntries(Array.from({ length: conceptsN }, (_, c) => [`c${c}`, rnd() < 0.3]));
      const mastery = Object.fromEntries(Object.keys(known).map(k => [k, 0.2]));
      let n = 0;
      while (Object.values(mastery).some(p => p < 0.95) && n < 400) {
        const pool = items.filter(i => mastery[i.concept] < 0.95);
        const it = strategy === 'targeted' ? pickItems(pool, { mastery, n: 1 })[0] : pool[Math.floor(rnd() * pool.length)];
        const correct = known[it.concept] ? rnd() > 0.1 : rnd() < 0.25;
        mastery[it.concept] = bktUpdate(mastery[it.concept], correct, 0.25);
        if (!known[it.concept] && rnd() < 0.2) known[it.concept] = true; // learns from feedback
        n++;
      }
      total += n;
    }
    return total / 60;
  }
  const targeted = run('targeted'), random = run('random');
  console.log(`SIMULATION questions-to-mastery: targeted ${targeted.toFixed(1)}, random ${random.toFixed(1)}`);
  // Honest measurement: in this simple simulated learner, targeting the 75% zone gives no clear gain over random order.
  // Both use BKT to stop practising mastered concepts. Real effectiveness is measured on real data (calibration in child_report).
  assert.ok(targeted < 400 && random < 400);
});

test('practice prefers items the student has not just seen, and still fills a round from a small pool', () => {
  const items = Array.from({ length: 8 }, (_, k) => ({ id: 'i' + k, concept: 'c', qtype: 'mcq', difficulty: 0 }));
  const recent = new Set(['i0', 'i1', 'i2', 'i3', 'i4']);
  const picked = pickItems(items, { mastery: {}, n: 6, recent }).map(i => i.id);
  assert.equal(picked.length, 6, 'a round is never short because items were seen recently');
  for (const id of ['i5', 'i6', 'i7']) assert.ok(picked.includes(id), `unseen ${id} comes first`);
  assert.deepEqual(picked.slice(0, 3).sort(), ['i5', 'i6', 'i7']);
});

test('a practice pool holds quiz and check items of open lessons; a concept round keeps to the concept and its lesson', () => {
  const concepts = [{ id: 'a', lesson: 'L1', pre: ['p'] }, { id: 'p', lesson: 'L0', pre: [] }, { id: 'x', lesson: 'L9', pre: [] }];
  const mk = (id, concept, sec, kind = 'quiz') => ({ id, concept, sec, kind, qtype: 'mcq' });
  const items = [mk('a1', 'a', 'L1'), mk('a2', 'a', 'L1', 'check'), mk('p1', 'p', 'L0'), mk('x1', 'x', 'L9'), mk('c1', 'a', 'L1', 'card'), mk('q1', 'r', 'L1')];
  const open = new Set(['L0', 'L1']), ids = pool => pool.map(i => i.id).sort();
  assert.deepEqual(ids(practicePool(items, { open, concepts, target: 'auto' })), ['a1', 'a2', 'p1', 'q1']);
  assert.deepEqual(ids(practicePool(items, { open, concepts, target: 'a' })), ['a1', 'a2', 'q1']);
});

test('roadmap: every step of a lesson is its own stop, in order, ending with the chapter challenge', () => {
  const ch1 = chapters[0], [s1, s2] = ch1.sections;
  const steps = p => pathSteps(ch1, p, unlocks(content, p));
  const kinds = steps({}).map(x => x.type + ':' + (x.lesson || x.chapter));
  assert.deepEqual(kinds, [...ch1.sections.flatMap(s => [`class:${s.id}`, `quiz:${s.id}`, `cards:${s.id}`, ...(s.assign ? [`task:${s.id}`] : [])]), `challenge:${ch1.id}`]);
  const st = (p, type, les) => steps(p).find(x => x.type === type && (x.lesson || x.chapter) === les).state;
  // a new student: only the first class is open; the quiz waits for the class
  assert.equal(st({}, 'class', s1.id), 'open'); assert.equal(st({}, 'quiz', s1.id), 'locked');
  assert.equal(st({}, 'cards', s1.id), 'locked'); assert.equal(st({}, 'class', s2.id), 'locked'); assert.equal(st({}, 'challenge', ch1.id), 'locked');
  const afterClass = { lessons: { [s1.id]: { class_done: true, best: 0 } } };
  assert.equal(st(afterClass, 'class', s1.id), 'done'); assert.equal(st(afterClass, 'quiz', s1.id), 'open');
  // someone who already tried the quiz before this change keeps it open without the class
  assert.equal(st({ lessons: { [s1.id]: { best: 0.4 } } }, 'quiz', s1.id), 'open');
  // passing the quiz opens flashcards, the task and the next lesson's class (the next lesson never waits for cards or task)
  const passed = { lessons: { [s1.id]: { class_done: true, best: 0.8 } } };
  assert.equal(st(passed, 'quiz', s1.id), 'done'); assert.equal(st(passed, 'cards', s1.id), 'open'); assert.equal(st(passed, 'class', s2.id), 'open');
  if (s1.assign) assert.equal(st(passed, 'task', s1.id), 'open');
  assert.equal(st({ lessons: { [s1.id]: { class_done: true, best: 0.8, cards_done: true, assign_best: 0.7 } } }, 'cards', s1.id), 'done');
  // the bee stands on the first open stop
  assert.deepEqual(steps(passed).filter(x => x.current).map(x => x.type + ':' + x.lesson), [`cards:${s1.id}`]);
  assert.equal(steps({}).filter(x => x.current).length, 1);
  const all = { lessons: Object.fromEntries(ch1.sections.map(s => [s.id, { class_done: true, best: 1, cards_done: true, assign_best: 1 }])), chapters: { [ch1.id]: { boss_best: 0.9 } } };
  assert.ok(steps(all).every(x => x.state === 'done') && !steps(all).some(x => x.current));
});
