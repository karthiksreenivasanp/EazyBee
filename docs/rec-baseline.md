# Recommendation baseline (simulated)

All numbers below are **simulated**. They come from `scripts/sim-learners.mjs` running the app's own models on synthetic students whose true knowledge is known. They describe how the engine behaves under the stated assumptions, not how real children learn.

Run: `node scripts/sim-learners.mjs --seed 1 --students 200 --sessions 30 --report docs/rec-baseline.md`. Code: `public/models.js` as of this commit. 61864 attempts in total, 36000 of them in practice rounds.

| Metric | Baseline | What it means |
| --- | --- | --- |
| Brier score of `predict` (lower is better) | 0.1788 | Mean squared gap between predicted and actual correctness |
| ECE, 10 bins (lower is better) | 0.0460 | Average gap between predicted and observed success per bin |
| Mastery gain per practice item | 0.0334 | Unknown concepts that became known per practice item served |
| True mastery at start → after | 20.1% → 33.1% | Without practice rounds: 29.6% |
| Coverage of opened concepts | 69.4% | Opened concepts practised at least once |
| Question types per 6-item set | 3.55 | Distinct question types |
| Concepts per 6-item set | 2.52 | Distinct concepts |
| Repeated practice items | 67.5% | Served again after an earlier round (the app passes no `recent` set) |
| Lessons passed per student | 12.73 | Out of 36 |
| Time per pick (median / p95) | 0.004 / 0.02 ms | Node on the build machine; varies by run |

## Calibration by bin

| Predicted range | Attempts | Mean predicted | Observed correct |
| --- | --- | --- | --- |
| 0.1-0.2 | 207 | 0.184 | 0.198 |
| 0.2-0.3 | 1662 | 0.259 | 0.321 |
| 0.3-0.4 | 6478 | 0.359 | 0.392 |
| 0.4-0.5 | 6686 | 0.443 | 0.448 |
| 0.5-0.6 | 3704 | 0.552 | 0.542 |
| 0.6-0.7 | 6052 | 0.651 | 0.629 |
| 0.7-0.8 | 5012 | 0.748 | 0.719 |
| 0.8-0.9 | 6578 | 0.857 | 0.835 |
| 0.9-1 | 25485 | 0.941 | 0.861 |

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
