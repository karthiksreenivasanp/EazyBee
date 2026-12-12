// Learning models shared by the app and tests. The server (submit_attempts) is authoritative for mastery, ability,
// difficulty, Pots and lives; these copies give instant feedback offline and drive what to study next.

// ---------- Bayesian Knowledge Tracing (same parameters as the server) ----------
export const BKT = { prior: 0.2, slip: 0.1, learn: 0.15 };
export const GUESS = { mcq: 0.25, pic: 0.25, fill: 0.25, tf: 0.5, ar: 0.25, case: 0.15, order: 0.05, match: 0.1, seq: 0.05, sort: 0.08, label: 0.08, spot: 0.1, card: 0.2, check: 0.25, voice: 0.1 };
export function guessOf(qtype, { hints = 0, ms = 5000 } = {}) {
  let g = GUESS[qtype] ?? 0.2;
  if (hints > 0) g += 0.3;
  if (ms < 1200) g += 0.1;
  return Math.min(0.9, g);
}
export function bktUpdate(pL, correct, g, { slip = BKT.slip, learn = BKT.learn } = {}) {
  const post = correct ? pL * (1 - slip) / (pL * (1 - slip) + (1 - pL) * g) : pL * slip / (pL * slip + (1 - pL) * (1 - g));
  return post + (1 - post) * learn;
}
export const pCorrectBKT = (pL, g, slip = BKT.slip) => pL * (1 - slip) + (1 - pL) * g;

// ---------- Elo-style Rasch IRT ----------
export const sigmoid = x => 1 / (1 + Math.exp(-x));
export const logit = p => Math.log(Math.max(1e-4, p) / Math.max(1e-4, 1 - p));
export function eloUpdate(theta, thetaN, b, bN, score) {
  const p = sigmoid(theta - b);
  const ks = Math.max(0.08, 0.4 / (1 + 0.05 * thetaN)), ki = Math.max(0.05, 0.4 / (1 + 0.05 * bN));
  return { theta: theta + ks * (score - p), b: b - ki * (score - p), p };
}
// Combined prediction used for item choice: mastery of the concept plus ability vs item difficulty.
export const predict = (pL, qtype, theta, b) => sigmoid(logit(pCorrectBKT(pL, guessOf(qtype))) + 0.5 * (theta - b));

// ---------- FSRS-5 spaced repetition ----------
export const FSRS_W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5, FACTOR = 19 / 81, DAY = 864e5;
const clampD = d => Math.min(10, Math.max(1, d));
export const retrievability = (tDays, S) => Math.pow(1 + FACTOR * tDays / S, DECAY);
export const intervalDays = (S, retention = 0.9) => S / FACTOR * (Math.pow(retention, 1 / DECAY) - 1);
const d0 = (g, w) => clampD(w[4] - Math.exp(w[5] * (g - 1)) + 1);
// card: { stability, difficulty, due, last_review, reps, lapses } (null = new). grade: 1 Again, 2 Hard, 3 Good, 4 Easy.
export function fsrs(card, grade, now = Date.now(), { w = FSRS_W, retention = 0.9, maxDays = 180 } = {}) {
  let S, D, reps = (card?.reps || 0) + 1, lapses = card?.lapses || 0;
  if (!card || !card.stability) {
    S = w[grade - 1]; D = d0(grade, w);
  } else {
    const t = Math.max(0, (now - new Date(card.last_review).getTime()) / DAY);
    const R = retrievability(t, card.stability);
    const dD = -w[6] * (grade - 3);
    D = clampD(w[7] * d0(4, w) + (1 - w[7]) * (card.difficulty + dD * (10 - card.difficulty) / 9));
    if (t < 1) S = card.stability * Math.exp(w[17] * (grade - 3 + w[18]));
    else if (grade === 1) { S = Math.min(card.stability, w[11] * Math.pow(card.difficulty, -w[12]) * (Math.pow(card.stability + 1, w[13]) - 1) * Math.exp(w[14] * (1 - R))); lapses++; }
    else S = card.stability * (1 + Math.exp(w[8]) * (11 - card.difficulty) * Math.pow(card.stability, -w[9]) * (Math.exp(w[10] * (1 - R)) - 1) * (grade === 2 ? w[15] : 1) * (grade === 4 ? w[16] : 1));
  }
  S = Math.max(0.1, S);
  const days = grade === 1 ? 0 : Math.min(maxDays, Math.max(1, Math.round(intervalDays(S, retention))));
  const due = grade === 1 ? now + 10 * 60e3 : now + days * DAY;
  return { stability: S, difficulty: D, due: new Date(due).toISOString(), last_review: new Date(now).toISOString(), reps, lapses, days };
}

// ---------- unlocks: mastery-based, never Pots-based ----------
// progress: { lessons: {id:{best,stars}}, chapters: {id:{boss_best}}, terms: {1:{best}} }
export const PASS = 0.6;
export function unlocks(content, progress) {
  const open = { lessons: new Set(), chapters: new Set(), boss: new Set(), terms: new Set([1]), termTest: new Set() };
  const lp = id => progress.lessons?.[id]?.best ?? 0;
  const passedTerm = t => (progress.terms?.[t]?.best ?? 0) >= PASS;
  for (const term of content.terms) {
    if (term.id > 1 && !passedTerm(term.id - 1)) continue;
    open.terms.add(term.id);
    let prevBoss = true;
    for (const ch0 of term.chapters) {
      const ch = typeof ch0 === 'string' ? content.chapters.find(c => c.id === ch0) : ch0;
      if (!prevBoss) break;
      open.chapters.add(ch.id);
      let prev = true;
      for (const s of ch.sections) { if (!prev) break; open.lessons.add(s.id); prev = lp(s.id) >= PASS; }
      if (prev) open.boss.add(ch.id);
      prevBoss = (progress.chapters?.[ch.id]?.boss_best ?? 0) >= PASS;
    }
    if (prevBoss && term.chapters.every(c => (progress.chapters?.[c.id || c]?.boss_best ?? 0) >= PASS)) open.termTest.add(term.id);
  }
  return open;
}

// ---------- what to study next ----------
// mastery: {conceptId: p}, memory: [{item_id,due}], concepts: [{id, pre:[..], lesson}], open: unlocks()
export function recommend({ concepts, mastery, memory = [], open, now = Date.now(), current }) {
  const p = id => mastery[id] ?? BKT.prior;
  const due = memory.filter(m => new Date(m.due).getTime() <= now);
  const out = [];
  if (due.length >= 5) out.push({ kind: 'recall', n: due.length, why: `${due.length} cards are ready to review` });
  // weak concepts from lessons already studied; route to an unmastered prerequisite first
  const studied = concepts.filter(c => open.lessons.has(c.lesson) && mastery[c.id] != null);
  const weak = studied.filter(c => p(c.id) < 0.5).sort((a, b) => p(a.id) - p(b.id));
  const seen = new Set();
  for (const c of weak) {
    const pre = (c.pre || []).map(id => concepts.find(k => k.id === id)).find(k => k && p(k.id) < 0.5 && open.lessons.has(k.lesson));
    const target = pre || c;
    if (seen.has(target.id)) continue; seen.add(target.id);
    out.push({ kind: 'practice', concept: target.id, lesson: target.lesson, why: pre ? `"${pre.name}" first: it is needed for "${c.name}"` : `"${c.name}" needs more practice` });
    if (seen.size >= 3) break;
  }
  if (current) out.push({ kind: 'lesson', lesson: current, why: 'Continue your path' });
  if (due.length && due.length < 5) out.push({ kind: 'recall', n: due.length, why: `${due.length} cards to review` });
  return out;
}
// Items for a practice round, built the same way in the app and in scripts/sim-learners.mjs: 'auto' = every quiz and
// check item of the open lessons; a concept = its own items and its lesson's.
export function practicePool(items, { open, target = 'auto', concepts = [] }) {
  const usable = items.filter(i => open.has(i.sec) && (i.kind === 'quiz' || i.kind === 'check'));
  if (target === 'auto') return usable;
  const k = concepts.find(c => c.id === target);
  return usable.filter(i => i.concept === target || i.sec === k?.lesson);
}
// Practice remembers the items of this many earlier rounds (public/learn.js) and serves others first.
export const RECENT_ROUNDS = 3;
// Pick practice items near the target success rate (desirable difficulty ≈ 75%). Items seen in recent rounds go
// to the back of the queue: they are used only when the pool has too few others to fill the round.
export function pickItems(items, { mastery, theta = 0, n = 6, target = 0.75, recent = new Set() }) {
  const scored = items.map(i => ({ i, seen: recent.has(i.id) ? 1 : 0, p: predict(mastery[i.concept] ?? BKT.prior, i.qtype, theta, i.difficulty ?? 0) }));
  scored.sort((a, b) => a.seen - b.seen || Math.abs(a.p - target) - Math.abs(b.p - target));
  return scored.slice(0, n).map(s => ({ ...s.i, p_pred: s.p }));
}
// ---------- mock exams ----------
// A paper in the order of the school papers' objective parts: 1-mark questions, 2-mark, 3-mark, then case studies
// (37 marks). Questions come from the lesson quizzes and chapter challenges of the chapters in scope; the chapter asked
// least so far goes next, so every chapter in scope appears.
export const EXAM_BLUEPRINT = [{ marks: 1, n: 12 }, { marks: 2, n: 4 }, { marks: 3, n: 3 }, { qtype: 'case', n: 4 }];
const inSection = (i, b) => (i.kind === 'quiz' || i.kind === 'boss') && (b.qtype ? i.qtype === b.qtype : i.qtype !== 'case' && (i.marks ?? 1) === b.marks);
export function examPaper(items, chapters, { rng = Math.random } = {}) {
  const asked = new Map(chapters.map(c => [c, 0])), used = new Set(), out = [];
  for (const b of EXAM_BLUEPRINT) {
    const pool = new Map(chapters.map(c => [c, items.filter(i => i.ch === c && inSection(i, b))]));
    for (let j = 0; j < b.n; j++) {
      const open = chapters.filter(c => pool.get(c).some(i => !used.has(i.id)));
      if (!open.length) break;
      const least = Math.min(...open.map(c => asked.get(c))), cands = open.filter(c => asked.get(c) === least);
      const c = cands[Math.floor(rng() * cands.length)], left = pool.get(c).filter(i => !used.has(i.id));
      const q = left[Math.floor(rng() * left.length)];
      used.add(q.id); asked.set(c, least + 1); out.push(q.id);
    }
  }
  return out;
}

// Placement: adaptive, picks the next item whose difficulty is closest to the current ability estimate.
export function placementNext(pool, theta, used) {
  return pool.filter(i => !used.has(i.id)).sort((a, b) => Math.abs((a.difficulty ?? 0) - theta) - Math.abs((b.difficulty ?? 0) - theta))[0] || null;
}
export function placementTheta(answers) {
  let th = 0;
  answers.forEach((a, k) => { const p = sigmoid(th - (a.difficulty ?? 0)); th += (1.2 / (1 + 0.4 * k)) * ((a.correct ? 1 : 0) - p); });
  return Math.max(-3, Math.min(3, th));
}
