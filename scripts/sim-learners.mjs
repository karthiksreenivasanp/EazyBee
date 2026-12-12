// Synthetic-learner harness for the recommendation engine (R05).
// Runs the app's own models (public/models.js) on simulated students whose true knowledge is known, so changes to
// item choice or the learner model can be compared against a recorded baseline. Every number it produces is
// SIMULATED: it says how the engine behaves on these assumptions, not how real children learn.
//
//   node scripts/sim-learners.mjs --seed 1 --students 200 --sessions 30 [--policy baseline|nopractice] [--report docs/rec-baseline.md]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { useBundle, C } from '../public/content.js';
import { BKT, GUESS, bktUpdate, guessOf, predict, pickItems, practicePool, recommend, unlocks, eloUpdate, sigmoid, PASS, RECENT_ROUNDS } from '../public/models.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/content.json'), 'utf8'));
useBundle(BUNDLE);

// Assumptions of the simulated world (kept in one place so the report can print them).
export const WORLD = {
  conceptDifficultySd: 0.6,     // true concept difficulty ~ N(0, sd)
  learnRate: [0.08, 0.3],       // chance an attempt on an unknown concept teaches it, before student and prerequisite effects
  learnerSpeed: [0.6, 1.4],     // per-student multiplier on learning
  prereqFactor: 0.4,            // learning is slower while a prerequisite is unknown
  teachRate: 0.35,              // chance the lesson's teaching makes an unknown concept known
  startOffset: 1.5,             // P(known at start) = sigmoid(ability - difficulty - offset)
  itemSd: 0.5,                  // true item difficulty within its concept ~ N(0, sd)
  forget: 0.02                  // chance per session that a known concept is forgotten
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const normal = R => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
const uni = (R, [a, b]) => a + (b - a) * R();
const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const quantile = (a, q) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

const concepts = [...C.concepts.values()].map(k => ({ id: k.id, name: k.name, pre: k.pre || [], lesson: k.lesson }));
const conceptById = new Map(concepts.map(k => [k.id, k]));
const lessonsInOrder = BUNDLE.chapters.flatMap(ch => ch.sections.map(s => ({ id: s.id, ch: ch.id })));
const itemsByLesson = kind => { const m = new Map(); for (const i of BUNDLE.items) if (i.kind === kind) (m.get(i.sec) || m.set(i.sec, []).get(i.sec)).push(i); return m; };
const quizOf = itemsByLesson('quiz');
const bossOf = new Map(BUNDLE.chapters.map(ch => [ch.id, BUNDLE.items.filter(i => i.kind === 'boss' && i.ch === ch.id)]));

// recentRounds: how many earlier practice rounds count as recent (public/learn.js keeps RECENT_ROUNDS of them)
export function simulate({ seed = 1, students = 200, sessions = 30, policy = 'baseline', recentRounds = RECENT_ROUNDS } = {}) {
  const R = rng(seed);
  // the world: true difficulty and learning rate per concept, true difficulty per item
  const cDiff = new Map(concepts.map(k => [k.id, WORLD.conceptDifficultySd * normal(R)]));
  const cLearn = new Map(concepts.map(k => [k.id, uni(R, WORLD.learnRate)]));
  const iDiff = new Map(BUNDLE.items.map(i => [i.id, WORLD.itemSd * normal(R)]));
  // the app's shared item difficulty (Elo), learned from every student's answers as the server does
  const b = new Map(), bN = new Map();
  const pop = Array.from({ length: students }, () => {
    const ability = normal(R), speed = uni(R, WORLD.learnerSpeed);
    const known = new Map(concepts.map(k => [k.id, R() < sigmoid(ability - cDiff.get(k.id) - WORLD.startOffset)]));
    return { speed, known, start: mean([...known.values()].map(Number)), mastery: {}, theta: 0, thetaN: 0, progress: { lessons: {}, chapters: {}, terms: {} }, seen: new Set(), practiced: new Set(), rounds: [] };
  });

  const preds = [], sets = [], pickMs = [];
  let practiceItems = 0, practiceGains = 0, repeats = 0, recentRepeats = 0;

  const prereqKnown = (st, c) => conceptById.get(c).pre.every(p => !conceptById.has(p) || st.known.get(p));
  const answer = (st, item, fromPractice) => {
    const c = item.concept, bt = iDiff.get(item.id);
    const pTrue = st.known.get(c) ? 1 - (0.06 + 0.12 * sigmoid(bt)) : (GUESS[item.qtype] ?? 0.2) * (1 - 0.3 * sigmoid(bt));
    const ok = R() < pTrue;
    // what the app believes before the answer, then its update (same order as submit_attempts)
    const pL = st.mastery[c] ?? BKT.prior, bi = b.get(item.id) ?? 0, bn = bN.get(item.id) ?? 0;
    preds.push([predict(pL, item.qtype, st.theta, bi), ok ? 1 : 0]);
    st.mastery[c] = bktUpdate(pL, ok, guessOf(item.qtype));
    const e = eloUpdate(st.theta, st.thetaN, bi, bn, ok ? 1 : 0);
    st.theta = e.theta; st.thetaN++; b.set(item.id, e.b); bN.set(item.id, bn + 1);
    // the attempt and its feedback can teach the concept
    if (!st.known.get(c) && R() < cLearn.get(c) * st.speed * (prereqKnown(st, c) ? 1 : WORLD.prereqFactor)) { st.known.set(c, true); if (fromPractice) practiceGains++; }
    return ok;
  };
  const quiz = (st, items) => items.length ? items.filter(i => answer(st, i, false)).length / items.length : 0;

  for (let day = 0; day < sessions; day++) for (const st of pop) {
    for (const k of concepts) if (st.known.get(k.id) && R() < WORLD.forget) st.known.set(k.id, false);
    const open = unlocks(BUNDLE, st.progress);
    // one study block: the next lesson, else the chapter boss, else the term test
    const current = lessonsInOrder.find(l => open.lessons.has(l.id) && (st.progress.lessons[l.id]?.best ?? 0) < PASS);
    if (current) {
      for (const k of concepts) if (k.lesson === current.id && !st.known.get(k.id) && R() < WORLD.teachRate * st.speed * (prereqKnown(st, k.id) ? 1 : 0.5)) st.known.set(k.id, true);
      const sc = quiz(st, quizOf.get(current.id) || []);
      st.progress.lessons[current.id] = { best: Math.max(sc, st.progress.lessons[current.id]?.best ?? 0) };
    } else {
      const ch = BUNDLE.chapters.find(c => open.boss.has(c.id) && (st.progress.chapters[c.id]?.boss_best ?? 0) < PASS);
      if (ch) { const sc = quiz(st, bossOf.get(ch.id)); st.progress.chapters[ch.id] = { boss_best: Math.max(sc, st.progress.chapters[ch.id]?.boss_best ?? 0) }; }
      else for (const t of BUNDLE.terms) if (open.termTest.has(t.id) && (st.progress.terms[t.id]?.best ?? 0) < PASS) {
        const sc = quiz(st, t.chapters.flatMap(c => bossOf.get(c).slice(0, 2)));
        st.progress.terms[t.id] = { best: Math.max(sc, st.progress.terms[t.id]?.best ?? 0) };
        break;
      }
    }
    if (policy === 'nopractice') continue;
    // one practice round, built exactly as buildQuiz('practice') does in public/learn.js
    const open2 = unlocks(BUNDLE, st.progress);
    const cur = lessonsInOrder.find(l => open2.lessons.has(l.id) && (st.progress.lessons[l.id]?.best ?? 0) < PASS)?.id || null;
    const rec = recommend({ concepts, mastery: st.mastery, memory: [], open: open2, current: cur });
    const target = rec.find(r => r.kind === 'practice')?.concept || 'auto';
    const pool = practicePool(BUNDLE.items, { open: open2.lessons, concepts, target });
    if (!pool.length) continue;
    const t0 = performance.now();
    const recent = new Set(recentRounds ? st.rounds.slice(-recentRounds).flat() : []);
    const picked = pickItems(pool.map(i => ({ ...i, difficulty: b.get(i.id) ?? 0 })), { mastery: st.mastery, theta: st.theta, n: 6, recent });
    const last3 = new Set(st.rounds.slice(-3).flat());   // measured over the same 3-round window whatever the policy
    recentRepeats += picked.filter(i => last3.has(i.id)).length;
    st.rounds.push(picked.map(i => i.id));
    pickMs.push(performance.now() - t0);
    sets.push({ types: new Set(picked.map(i => i.qtype)).size, concepts: new Set(picked.map(i => i.concept)).size });
    for (const i of picked) { practiceItems++; if (st.seen.has(i.id)) repeats++; st.seen.add(i.id); st.practiced.add(i.concept); answer(st, i, true); }
  }

  // calibration of predict(): Brier score and expected calibration error over 10 equal-width bins
  const brier = mean(preds.map(([p, o]) => (p - o) ** 2));
  const bins = Array.from({ length: 10 }, () => [0, 0, 0]);
  for (const [p, o] of preds) { const k = Math.min(9, Math.floor(p * 10)); bins[k][0] += p; bins[k][1] += o; bins[k][2]++; }
  const ece = bins.reduce((s, [ps, os, n]) => s + (n ? Math.abs(ps / n - os / n) * n : 0), 0) / Math.max(1, preds.length);
  const coverage = mean(pop.map(st => { const open = unlocks(BUNDLE, st.progress); const opened = concepts.filter(k => open.lessons.has(k.lesson)); return opened.length ? opened.filter(k => st.practiced.has(k.id)).length / opened.length : 0; }));

  return {
    simulated: true, policy, seed, students, sessions, recentRounds,
    attempts: preds.length, practiceItems,
    brier: round(brier), ece: round(ece),
    startMastery: round(mean(pop.map(st => st.start))),
    finalMastery: round(mean(pop.map(st => mean([...st.known.values()].map(Number))))),
    gainPerPracticeItem: round(practiceItems ? practiceGains / practiceItems : 0),
    coverage: round(coverage),
    typesPerSet: round(mean(sets.map(s => s.types)), 2), conceptsPerSet: round(mean(sets.map(s => s.concepts)), 2),
    repeatShare: round(practiceItems ? repeats / practiceItems : 0),
    recentRepeatShare: round(practiceItems ? recentRepeats / practiceItems : 0),
    lessonsPassed: round(mean(pop.map(st => Object.values(st.progress.lessons).filter(l => l.best >= PASS).length)), 2),
    calibrationBins: bins.map(([ps, os, n], k) => ({ bin: `${k / 10}-${(k + 1) / 10}`, n, predicted: n ? round(ps / n, 3) : null, observed: n ? round(os / n, 3) : null })),
    latency: { picks: pickMs.length, medianMs: round(quantile(pickMs, 0.5), 3), p95Ms: round(quantile(pickMs, 0.95), 3) }
  };
}

export function report(base, none, prev) {
  const pct = x => (x * 100).toFixed(1) + '%';
  const m = r => ({
    brier: r.brier.toFixed(4), ece: r.ece.toFixed(4), gain: r.gainPerPracticeItem.toFixed(4), mastery: `${pct(r.startMastery)} → ${pct(r.finalMastery)}`,
    coverage: pct(r.coverage), types: r.typesPerSet.toFixed(2), concepts: r.conceptsPerSet.toFixed(2), repeats: pct(r.repeatShare),
    recent: pct(r.recentRepeatShare), lessons: r.lessonsPassed.toFixed(2), time: `${r.latency.medianMs} / ${r.latency.p95Ms} ms`
  });
  const a = m(base), p = m(prev);
  const rows = [
    ['Brier score of `predict` (lower is better)', a.brier, p.brier, 'Mean squared gap between predicted and actual correctness'],
    ['ECE, 10 bins (lower is better)', a.ece, p.ece, 'Average gap between predicted and observed success per bin'],
    ['Mastery gain per practice item', a.gain, p.gain, 'Unknown concepts that became known per practice item served'],
    ['True mastery at start → after', a.mastery, p.mastery, `Without practice rounds: ${pct(none.finalMastery)}`],
    ['Coverage of opened concepts', a.coverage, p.coverage, 'Opened concepts practised at least once'],
    ['Question types per 6-item set', a.types, p.types, 'Distinct question types'],
    ['Concepts per 6-item set', a.concepts, p.concepts, 'Distinct concepts'],
    ['Repeated practice items', a.repeats, p.repeats, 'Served again after any earlier round'],
    ['Repeats from the last 3 rounds', a.recent, p.recent, 'Served again within 3 rounds of the last time'],
    ['Lessons passed per student', a.lessons, p.lessons, `Out of ${lessonsInOrder.length}`],
    ['Time per pick (median / p95)', a.time, p.time, 'Node on the build machine; varies by run']
  ];
  return `# Recommendation baseline (simulated)

All numbers below are **simulated**. They come from \`scripts/sim-learners.mjs\` running the app's own models on synthetic students whose true knowledge is known. They describe how the engine behaves under the stated assumptions, not how real children learn.

Run: \`node scripts/sim-learners.mjs --seed ${base.seed} --students ${base.students} --sessions ${base.sessions} --report docs/rec-baseline.md\`. Code: \`public/models.js\` as of this commit. ${base.attempts} attempts in total, ${base.practiceItems} of them in practice rounds.

The current engine keeps the items of the last ${base.recentRounds} practice rounds and serves other items first. The middle column is the same code with that memory turned off, which is the original baseline.

## Changes tried

| Change | Result (seed 1; seeds 2 and 3 agree) | Shipped |
| --- | --- | --- |
| Remember the last 3 practice rounds and serve unseen items first | Gain per practice item 0.033 → 0.042, coverage 69% → 77%, ECE 0.046 → 0.044. Brier rose 0.179 → 0.184, because less-practised items are harder to predict | Yes |
| Widen a small concept pool with prerequisite and related concepts | On top of the memory: gain 0.042 → 0.041 and slightly lower final mastery. On its own: below the baseline | No |

Repeats stay near half because a concept round draws only from that concept and its lesson, usually 6–8 items. More items per concept (requirement R06) is what lowers them further.

| Metric | Current engine | Without recent-item memory | What it means |
| --- | --- | --- | --- |
${rows.map(r => `| ${r.join(' | ')} |`).join('\n')}

## Calibration by bin

| Predicted range | Attempts | Mean predicted | Observed correct |
| --- | --- | --- | --- |
${base.calibrationBins.filter(b => b.n).map(b => `| ${b.bin} | ${b.n} | ${b.predicted} | ${b.observed} |`).join('\n')}

## How a session is simulated

Each simulated day, every student first studies: the next open lesson (teaching, then its quiz), else the chapter boss quiz, else the term test, unlocking as \`unlocks()\` allows. Then comes one practice round chosen as \`buildQuiz('practice')\` does: \`recommend()\` picks a weak concept (or \`auto\`) and \`pickItems()\` picks 6 items. After every answer the app's BKT and Elo updates run as on the server, with item difficulty shared across students. Recall cards are not simulated.

## Assumptions

| Assumption | Value |
| --- | --- |
${Object.entries(WORLD).map(([k, v]) => `| ${k} | ${Array.isArray(v) ? v.join(' to ') : v} |`).join('\n')}

A known concept is answered correctly with probability 1 − slip, where slip runs 0.06–0.18 with item difficulty. An unknown concept is answered by guessing, at the app's own guess rate for the question type, lowered by up to 30% for harder items.
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const opts = { seed: +arg('seed', 1), students: +arg('students', 200), sessions: +arg('sessions', 30), policy: arg('policy', 'baseline') };
  const base = simulate(opts);
  console.log(JSON.stringify(base, null, 1));
  const out = arg('report', null);
  if (out) { fs.writeFileSync(path.join(ROOT, out), report(base, simulate({ ...opts, policy: 'nopractice' }), simulate({ ...opts, recentRounds: 0 }))); console.error('wrote ' + out); }
}
