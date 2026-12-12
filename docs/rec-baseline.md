# Recommendation baseline (simulated)

All numbers below are **simulated**. They come from `scripts/sim-learners.mjs` running the app's own models on synthetic students whose true knowledge is known. They describe how the engine behaves under the stated assumptions, not how real children learn.

Run: `node scripts/sim-learners.mjs --seed 1 --students 200 --sessions 30 --report docs/rec-baseline.md`. Code: `public/models.js` as of this commit. 62006 attempts in total, 36000 of them in practice rounds.

The current engine keeps the items of the last 3 practice rounds and serves other items first. The middle column is the same code with that memory turned off, which is the original baseline.

## Changes tried

| Change | Result (seed 1; seeds 2 and 3 agree) | Shipped |
| --- | --- | --- |
| Remember the last 3 practice rounds and serve unseen items first | Gain per practice item 0.033 → 0.042, coverage 69% → 77%, ECE 0.046 → 0.044. Brier rose 0.179 → 0.184, because less-practised items are harder to predict | Yes |
| Widen a small concept pool with prerequisite and related concepts | On top of the memory: gain 0.042 → 0.041 and slightly lower final mastery. On its own: below the baseline | No |

Repeats stay near half because a concept round draws only from that concept and its lesson, usually 6–8 items. More items per concept (requirement R06) is what lowers them further.

| Metric | Current engine | Without recent-item memory | What it means |
| --- | --- | --- | --- |
| Brier score of `predict` (lower is better) | 0.1836 | 0.1788 | Mean squared gap between predicted and actual correctness |
| ECE, 10 bins (lower is better) | 0.0444 | 0.0460 | Average gap between predicted and observed success per bin |
| Mastery gain per practice item | 0.0416 | 0.0334 | Unknown concepts that became known per practice item served |
| True mastery at start → after | 20.1% → 34.5% | 20.1% → 33.1% | Without practice rounds: 29.6% |
| Coverage of opened concepts | 77.4% | 69.4% | Opened concepts practised at least once |
| Question types per 6-item set | 3.44 | 3.55 | Distinct question types |
| Concepts per 6-item set | 2.62 | 2.52 | Distinct concepts |
| Repeated practice items | 62.6% | 67.5% | Served again after any earlier round |
| Repeats from the last 3 rounds | 49.4% | 63.4% | Served again within 3 rounds of the last time |
| Lessons passed per student | 13.31 | 12.73 | Out of 36 |
| Time per pick (median / p95) | 0.009 / 0.036 ms | 0.006 / 0.02 ms | Node on the build machine; varies by run |

## Calibration by bin

| Predicted range | Attempts | Mean predicted | Observed correct |
| --- | --- | --- | --- |
| 0.1-0.2 | 174 | 0.183 | 0.264 |
| 0.2-0.3 | 1959 | 0.261 | 0.305 |
| 0.3-0.4 | 7453 | 0.358 | 0.393 |
| 0.4-0.5 | 7061 | 0.442 | 0.452 |
| 0.5-0.6 | 4074 | 0.553 | 0.537 |
| 0.6-0.7 | 6212 | 0.651 | 0.629 |
| 0.7-0.8 | 5292 | 0.749 | 0.729 |
| 0.8-0.9 | 6893 | 0.857 | 0.822 |
| 0.9-1 | 22888 | 0.939 | 0.861 |

## How a session is simulated

Each simulated day, every student first studies: the next open lesson (teaching, then its quiz), else the chapter boss quiz, else the term test, unlocking as `unlocks()` allows. Then comes one practice round chosen as `buildQuiz('practice')` does: `recommend()` picks a weak concept (or `auto`) and `pickItems()` picks 6 items. After every answer the app's BKT and Elo updates run as on the server, with item difficulty shared across students. Recall cards are not simulated.

## Assumptions

| Assumption | Value |
| --- | --- |
| conceptDifficultySd | 0.6 |
| learnRate | 0.08 to 0.3 |
| learnerSpeed | 0.6 to 1.4 |
| prereqFactor | 0.4 |
| teachRate | 0.35 |
| startOffset | 1.5 |
| itemSd | 0.5 |
| forget | 0.02 |

A known concept is answered correctly with probability 1 − slip, where slip runs 0.06–0.18 with item difficulty. An unknown concept is answered by guessing, at the app's own guess rate for the question type, lowered by up to 30% for harder items.
