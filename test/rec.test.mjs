// Synthetic-learner harness for the recommendation engine (R05). Results are simulated, never learning outcomes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../scripts/sim-learners.mjs';

const small = { seed: 7, students: 24, sessions: 10 };
const strip = r => { const { latency, ...rest } = r; return rest; };

test('the same seed gives the same results', () => {
  assert.deepEqual(strip(simulate(small)), strip(simulate(small)));
  assert.notDeepEqual(strip(simulate(small)), strip(simulate({ ...small, seed: 8 })));
});

test('every metric is in its valid range', () => {
  const r = simulate(small);
  for (const k of ['brier', 'ece', 'coverage', 'repeatShare', 'recentRepeatShare', 'finalMastery', 'startMastery']) assert.ok(r[k] >= 0 && r[k] <= 1, `${k}=${r[k]}`);
  assert.ok(r.attempts > 0 && r.practiceItems > 0);
  assert.ok(r.typesPerSet >= 1 && r.typesPerSet <= 6, `typesPerSet=${r.typesPerSet}`);
  assert.ok(r.conceptsPerSet >= 1 && r.conceptsPerSet <= 6, `conceptsPerSet=${r.conceptsPerSet}`);
  assert.ok(r.gainPerPracticeItem >= 0 && r.gainPerPracticeItem <= 1);
  assert.ok(r.latency.medianMs >= 0 && r.latency.p95Ms >= r.latency.medianMs);
  assert.equal(r.simulated, true);
});

test('the harness can tell practice from no practice', () => {
  const base = simulate(small), none = simulate({ ...small, policy: 'nopractice' });
  assert.ok(base.finalMastery > none.finalMastery, `${base.finalMastery} vs ${none.finalMastery}`);
  assert.equal(none.practiceItems, 0);
});

test('practice rounds remember recent items, so fewer of them repeat (simulated)', () => {
  const now = simulate(small), before = simulate({ ...small, recentRounds: 0 });
  assert.ok(now.recentRepeatShare < before.recentRepeatShare * 0.85, `repeats ${now.recentRepeatShare} vs ${before.recentRepeatShare}`);
  assert.ok(now.gainPerPracticeItem > before.gainPerPracticeItem, `gain ${now.gainPerPracticeItem} vs ${before.gainPerPracticeItem}`);
  assert.ok(now.ece <= before.ece + 0.01, `calibration ${now.ece} vs ${before.ece}`);
});
