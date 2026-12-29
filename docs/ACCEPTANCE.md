# EazyBee 2.0.2 acceptance report (6 Dec 2026)

Status words: **Verified** = passed an automated test against the live backend or in a browser; **Built, not
device-tested** = code compiled into the APK but not run on an Android phone (no emulator: the build machine has no
KVM; no physical device was available); **Not done** / **Blocked** as stated.

## Duolingo-style roadmap and cinematic classes (branch `feat/roadmap-visual-class`, 12 Dec 2026)
Requested: a chapter roadmap where every step is a stop, and classes animated like the reference videos. Mock exams
were dropped (PR #15 closed, not merged).

| Check | Result |
|---|---|
| `test/models.test.mjs` roadmap test (new): stop order per lesson, chapter challenge last, quiz waits for the class, flashcards and task open on the quiz pass, next lesson opens on the quiz pass, one current stop | Before the code: failed (no `pathSteps`). After: pass |
| `npm test` | 78 pass, 0 fail |
| Browser, 390 × 844 and 360 × 640, every Supabase call answered by fixtures (no live account): roadmap stops and states, current stop opens its screen, next lesson's class opens; classes in sky, lab, night and class scenes filmed every 2.2 s: camera zooms per step (1.1×–2.4×), labels stay readable and clear of the caption, quick check fits, Text shows the transcript; the `test/visual.py` classroom checks (updated) run locally: full-bleed and frameless, caption over the bottom of the scene, Text uses the dialogue frame, story caption clear of the student and the tag, quick check below the line; reduced motion turns the camera move and ambient life off | pass, no page errors |
| `python3 test/visual.py` against the live project | Not run here (it creates live accounts and needs `SUPABASE_SECRET_KEY` to delete them) |

## Lives never block learning (branch `feat/lives-never-block`, 12 Dec 2026)
Decision (requirement R14: no punitive mechanics, core learning always open). Before, at 0 lives:
- the server refused graded answers;
- the app stopped a test mid-way;
- a practice round won a life back only once per 4 hours (the Pots window).

Now a test always runs to the end and counts for mastery and unlocking. At 0 lives, correct answers earn no Pots until a
life comes back.

| Check | Result |
|---|---|
| `test/sql.test.mjs` (new): all migrations applied to a local PostgreSQL 16 with Supabase stand-ins; `submit_attempts` called as a student | Before the fix: the zero-lives answer was refused (`no lives`). After: 4/4 pass |
| `npm test` | all pass |
| App bundle builds; every module passes `node --check` | pass |
| Browser suites, live database | not run: no service key in this session. The migration applies on the next approved backend deploy |

## Recommendation baseline, simulated (branch `feat/rec-baseline`, 12 Dec 2026)
Adds `scripts/sim-learners.mjs` and `test/rec.test.mjs`; no change to app behaviour. Report: `docs/rec-baseline.md`
(seed 1, 200 simulated students × 30 sessions). All figures are simulated.

| Check | Result |
|---|---|
| `npm test` (adds `test/rec.test.mjs`: repeatable runs, valid ranges, practice vs no practice) | 72/72 pass |
| Same seed run twice | identical metrics (pick time excluded) |
| Seeds 1, 2, 3 | Brier 0.179 / 0.177 / 0.180; repeats 67.5 % / 65.6 % / 67.9 % |

Then, on the same branch: practice remembers each student's last 3 rounds and serves unseen items first
(`pickItems` `recent`, `practicePool` shared by the app and the harness). Simulated, seed 1:
- gain per practice item 0.033 → 0.042;
- coverage 69 % → 77 %;
- repeats within 3 rounds 63 % → 49 %;
- ECE 0.046 → 0.044, Brier 0.179 → 0.184.

Widening small pools with prerequisite and related concepts did not beat it and was not shipped. `npm test` passes
75/75 and the app bundle builds. The browser suites were not run (no service key to delete the accounts they create).

Findings for the next learning task: 67.5 % of practice items repeat an earlier round, because practice passes no `recent`
set to `pickItems`; `predict` is over-confident at the top (0.94 predicted vs 0.86 correct, the largest bin).

## Living stage: things in their place, moving like themselves (branch `feat/hd-art-sound`, 7 Dec 2026)
Replaces the extra moving layer (wisps, birds, motes) with motion that belongs to each scene. Screenshots and a
16 s preview of real lessons: `docs/screenshots/hd-art/stage-environments-*.png`, `living-stage.mp4`.

| Suite | Result |
|---|---|
| `npm test` (adds `test/env.test.mjs`: where each kind of thing sits in each backdrop, and every lesson story checked: fish under water, land animals on land) | 69/69 pass |
| `python3 test/visual.py` (adds: each actor's place, behaviour and shadow; seen through water; clothesline; resting things still; backdrop layers move with no clutter; tint on the picture; reduced-motion moves land exactly; smoothness) | 62/62 pass |
| `npm run test:cloud`, `python3 test/e2e_v2.py`, `python3 test/offline_sync.py` | **Not run**: this session has no `SUPABASE_SECRET_KEY`, so they could not delete the accounts they create. Code they cover (sign-in, sync, mentor) is unchanged. |
| Scene build to painted, all 83 lesson stories, before vs after (median, 3 runs each) | 33.2 ms vs 33.2 ms |

* Fixed: with reduced motion, a story `move` shifted the actor twice as far (the end frame stayed inline). Covered by
  the visual check.
* Story change: in "Habitats" the camel stood in the pond; it now stands on the far bank (`content/concepts-a.mjs`).
  `public/data/content.json` was rebuilt from the content source; it also picks up five earlier coordinate fixes
  that had not been rebuilt into it.
* `bash scripts/build-apk.sh dev` → `dist/EazyBee-dev.apk` (19.3 MB, publishable key only). Not tested on a phone.
* Three test accounts from the visual run remain and need deleting with the service key:
  `parent-eamnbq@example.com`, `bee-r84j-r69t@students.eazybee.app`, `bee-s7e4-5zw9@students.eazybee.app`.

## Detailed art, lively lessons, music and the mentor fix (branch `feat/hd-art-sound`, 7 Dec 2026)
All art and music are original, made for EazyBee.

| Suite | Result |
|---|---|
| `npm test` (adds detailed-art rules, songs, knowledge-base loader) | 60/60 pass |
| `npm run test:cloud` (adds live knowledge-base tests) | 28/28 pass |
| `python3 test/e2e_v2.py` | 23/23 pass |
| `python3 test/offline_sync.py` | pass |
| `python3 test/visual.py` (adds detailed art on stage, frog blink, idle motion on every actor, moving backdrops, opening iris, 60 fps check, songs audible and unclipped, every sound effect audible) | 57/57 pass |

| Measure (dev server, desktop Chromium, 6 alternating runs, median) | main | this branch |
|---|---|---|
| Boot to home path (the APK's bundled script) | 151 ms | 151.5 ms |
| Tap "Class" to stage painted | 25.5 ms | 29.5 ms (+4 ms: idle wrappers and moving backdrop) |

Unbundled, both this branch and the pixel-restyle branch boot about 25 % slower than main on the dev server (more
module files fetched import by import), so the APK build now bundles the script.

* Mentor knowledge base, found from live queries: the book passages were missing (a content publish from CI had
  cleared them), the search needed every word of a question in one passage, and questions in Indian languages
  could not match the English book. All three are fixed and covered by `test/kb.test.mjs`; Hindi answers now take
  about 2.6 s to the first words (translation adds about 0.5 s).
* `bash scripts/build-apk.sh dev` → `dist/EazyBee-dev.apk` (19.3 MB). Not tested on a phone here.

## Pixel restyle (branch `feat/gba-pixel-restyle`, 7 Dec 2026)
Every screen keeps its layout and behaviour; only the look changes (pixel frames, tiles, stepping stones, ten class
backdrops, ▶/▼ selection pointers, stepped motion). All art is original and drawn in code. Before/after screenshots:
`docs/screenshots/gba-restyle/`.

| Suite | Result |
|---|---|
| `npm test` (content, models, pixel toolkit, frames, tiles, backdrops) | 37/37 pass |
| `npm run test:cloud` (live Supabase + AI edge function) | 24/24 pass |
| `python3 test/e2e_v2.py` (Chromium, live backend) | 22/22 pass (new: a late session reply does not cover the screen the student moved to, and leaving still closes mastered doubts) |
| `python3 test/offline_sync.py` | pass |
| `python3 test/visual.py` (frames on every shared component; no clipping at 320 px with 130 % text; seasons; Devanagari wrap; home trail; classroom frames; 20 backdrop placements; pointer never covers option text or pictures; wrong-answer shake; reduced motion stops all motion; text follows the in-app Text size setting) | 45/45 pass |

| Measure (same dev server, desktop Chromium, 10 alternating runs each) | main | this branch |
|---|---|---|
| Boot to home path (median) | 161 ms | 163 ms (+1 %) |
| Tap "Class" to stage painted (median) | 26.5 ms | 28 ms (+6 %) |

The first measurement was +26 % to home: each shaded sprite was about 70 SVG elements. Drawing one path per colour
brought it inside the 10 % budget. Class start varies about ±10 % between runs at this size.

* Sprite audit: all 118 sprites rendered side by side at 48 px (12×12 original vs shaded 24×24). `check`, `cross`
  and `worm` read worse (one-pixel diagonals turned into speckle) and now use hand-drawn 24×24 art.
* Defect found and fixed: after a quiz, Recall or class, the server reply (up to about 10 s on a slow network)
  replaced whatever screen the student had moved to. This was the intermittent "store stall" noted below.
* Found in the final review and fixed: the skin had set text sizes in pixels, so the in-app Text size setting (the
  only text zoom in the APK) no longer enlarged buttons, options, headings and pills; all skin text sizes are now in rem.
* `bash scripts/build-apk.sh dev` → `dist/EazyBee-dev.apk` (19.1 MB with narration); the publishable key only.
  **Built, not device-tested**: no emulator (no KVM) and no phone available on the build machine.

## Test results (real runs)
| Suite | Result | What it covers |
|---|---|---|
| `npm test` (content + models) | 12/12 pass | 12 chapters, Term 1/Term 2 split, 83 concepts each with teach lines, quick check and valid story, 443 items, 127 graph edges with no prerequisite cycles, 36 assignments; BKT, Elo, FSRS-5 reference values, unlock rules, prerequisite routing, placement |
| `test/cloud.test.mjs` (live Supabase) | 12/12 pass | RLS isolation, no direct Pots/lives writes, internal functions not callable, server grading overrides a claimed answer, duplicate and replayed answers pay nothing, session recompute, store overspend/idempotency/equip rules, Bee Dash caps, guardian link (wrong code, single use, read-only, no other children), zero-lives guard, practice life refill, review schedule own-rows only, signed-out access |
| `test/ai.test.mjs` (live edge function + Sarvam) | 12/12 pass | auth required, grounded English answer, Hindi and Tamil replies, doubt saved and followed up, TTS + cache hit, STT language detection (hi/en), Android recording format `audio/webm;codecs=opus`, spoken-answer check, doubt resolution gated on mastery, account deletion |
| `test/e2e_v2.py` (Chromium, live backend) | 20/20 pass (final run) | sign-up → ID card → placement → path → classroom (stories, quick checks, pause, raise hand with real AI answer, speech Pause/Stop control, lip sync) → quiz (3 stars, server Pots) → unlock → drag-and-drop task → Recall → store buy + wear → grown-up link + report → back navigation → no overflow or clipped button text at 320–768 px and 100–130 % text → no request/JS errors |
| `test/offline_sync.py` | pass | 6 answers + 1 finished session queued offline, sent once after reconnecting, 0 duplicates on the server |

Found on a real phone after 2.0.0 and fixed in 2.0.1: speech-to-text rejected Android's recording type (fixed on the server), two-line buttons were squashed and clipped, and the pixel font was hard to read (now used only for the logo; all text is Nunito). 2.0.1 also adds a Pause/Stop control whenever Prof. Hexa speaks, "Listen again" in the doubt chat, tap-Hexa-to-pause in class, and a clean sign-out when a saved session's account no longer exists.

Two defects were found by these tests and fixed before the final build: the outbox could stay stuck after an offline
flush (offline answers never synced), and the review-schedule upsert was refused by column grants. In 1 of 6 e2e runs a
store request stalled with no timeout; every database request now has a 15 s limit and the store shows "Try again".

## 2.0.2 changes (verified)
* Classroom rebuilt as one stage with four camera modes: Prof. Hexa talks centre stage in a hexagon frame (ring follows the real voice level), steps away for the pixel story, returns side by side with the student's bee for the quick check, then a pinned **Remember** note summarises the idea (spoken). Student's bee stays in view and raises a hand when asking. 461 narration clips (idea intros and Remember lines added).
* Transcript panel: fixed 16 px text, scrolls; earlier lines stay readable above the current one. Android text zoom is fixed at 100 % (in-app Text size setting still works).
* Story labels never overlap; stories are letterboxed to fit any stage shape.
* Start-up: cached state opens the app at once (33 ms) and refreshes in the background with one database call (`my_snapshot`).
* Live remote config (`app_config`): a season switched on in the database reached an open app in 2.5–2.8 s and switching it off also applied live (`test/live_config.py`).
* Accounts deleted on the server sign out cleanly with a message.
* e2e 20/20, offline sync pass, live config pass, unit 12/12, cloud 12/12, AI 12/12.

## Measured performance
| Measure | Value |
|---|---|
| Welcome screen visible (local server, desktop Chromium) | 204 ms |
| App start after load (content + session), 4× CPU throttle | 10 ms |
| Home path render, 4× CPU throttle | 145 ms |
| Navigate to Store incl. network fetch, 4× CPU throttle | 460 ms |
| JS heap after a full session | 10 MB |
| Student sign-up (account + profile + state) | 5.8 s |
| Mentor doubt: first words on screen (app) | 2.4 s |
| Edge function: chat first text 1.3–2.0 s (context 0.8–1.4 s incl. language detection); TTS 1.4 s new / 0.8 s cached; STT 1.5 s | |
| Lesson narration | 293 pre-made clips, play from the APK (offline) |
| APK size | 11.6 MB (8.3 MB narration) · content bundle 256 KB |

## Requirements
| # | Requirement | Status | Evidence / notes |
|---|---|---|---|
| 1 | Private distribution, update detection, download progress, verification, install, content updates, recovery | Release channel **Verified**; in-app flow **Built, not device-tested** | APK in `releases` bucket, `app_releases` row public-readable, downloaded file hash re-checked; native plugin checks SHA-256 and signer, shows progress, opens Android installer (user confirms). Failed/damaged downloads are deleted and the old app keeps working. Content bundle updates via `content_meta` (client check implemented; not exercised with a v2 bundle). Portal page published. |
| 2 | Supabase backend, accounts, permanent ID, sync, RLS, offline, no duplicates | **Verified**, Google **Blocked** | cloud + offline tests. Google needs your OAuth client (see blockers). |
| 3 | Separate Student / Grown-up login; grown-up uses child ID + verification; Grownups removed from My Hive | **Verified** | e2e grown-up flow; "Me" only offers *Link a grown-up* (code), no grown-up area. |
| 4 | Any Bee Crew character; fixed mentor; lip sync from real audio; pause/stop while speaking | **Verified** | 15 bees selectable (Prof. Hexa reserved); visemes A–F recorded only while audio plays; mouth closes on pause. |
| 5 | AI mentor: knowledge graph, memory, RAG, follow-ups, text + voice, grounding, efficient retrieval | **Verified** (grounding is a prompt + retrieval constraint; no model can be guaranteed never to err) | ai tests; one-RPC context build. |
| 6 | Multilingual voice, same-language reply, pacing, speed, interruptible | **Verified** for Hindi/Tamil/English | 11 languages configured; others not individually tested. Speed 0.75–1.25× with pitch kept. |
| 7 | Classroom: pause, resume, replay, raise hand, resume after doubt, checks, adaptive explanation, saved position | **Verified**: pause, raise hand, resume, checks. Built: replay, back/next, "explain another way", saved position | |
| 8 | Pixel story for every concept | **Verified** structurally for all 83; rendered in browser for lesson 1 | 24 scene actions, 10 backdrops, 62 new sprites. |
| 9 | Recall flashcards with pictures, spaced repetition, mastery | **Verified** | FSRS-5; saved locally and in the cloud. |
| 10 | Image drag-and-drop assignments in Supabase | **Verified** (sort type); seq/label/spot built | 36 assignments; pointer drag + tap-to-place. |
| 11 | Adaptive recommendation: BKT, IRT/Elo, FSRS, placement, prerequisites, validated generation, effectiveness | **Verified** except generation: **Not done** | Effectiveness: calibration (Brier) per child; simulated learners showed no gain from 75 % targeting, so none is claimed. |
| 12 | Pots with server validation and ledger | **Verified** | |
| 13 | Store with functional items and inventory | **Verified** | hearts, hints, shields, costumes, game themes. |
| 14 | Lives, free recovery, achievements, Dino game Pots | **Verified** (server rules); Bee Dash screen built, game reward RPC tested | |
| 15 | "Term 1" naming, Subject → Term → Chapter → Lesson → Concept, cloud content, no invented syllabus | **Verified** | NCERT section order kept; two concepts corrected to match the book. |
| 16 | Responsive, safe areas, font scaling, no clipping | **Verified** in browser 320–768 px, 100–130 % text; safe areas **Built, not device-tested** | |
| 17 | Back, Home, Android back | In-app **Verified**; hardware back **Built, not device-tested** | |
| 18 | Interactive animations, reduced motion | Built; reduced-motion switch not automatically tested | |
| 19 | Sound: music ducking, separate volumes | Built; not automatically tested | |
| 20 | Educational psychology and privacy | Built | Classes, Recall and practice never locked by lives; no ads or leaderboards; first name only; account deletion verified. |
| 21 | Performance measurement | **Verified** | table above. |

## Limitations and blockers
1. **Rotate credentials.** The Sarvam key, the Supabase access token (`sbp_…`) and the new Sarvam key were all shared in chat. The previous Sarvam key had no credits left. After rotating, set the new Sarvam key as the `SARVAM_API_KEY` function secret.
2. **Google sign-in (blocked):** needs a Google Cloud OAuth client ID and secret added in Supabase → Auth → Providers → Google, plus `in.eazybee.app://auth` as a redirect URL. The app shows a "not set up yet" message until then.
3. **Android device testing:** 2.0.0 was installed and used on your phone (sign-in, class, quiz, Recall, microphone). The in-app updater (2.0.0 → 2.0.1), hardware back and haptics have not been confirmed on a device yet.
4. **v1.1 must be uninstalled once** (it was debug-signed); its on-phone progress does not carry over.
5. **Emails:** Supabase's built-in mailer only sends to project team members, so email confirmation is off; grown-up emails are not verified and password-reset emails will not arrive until a custom SMTP server is set up.
6. **Student password recovery:** students have no email; a forgotten password currently means a new account.
7. **AI-generated questions:** not implemented; all 443 questions are authored from the textbook.
8. **Narration** is pre-made in English only; other languages are spoken live (needs AI credits and internet).
9. **AI availability** depends on Sarvam credits; when they run out, the app says so and lessons keep working.
10. **The download page is static:** republish it when a new release ships. It is private until you share it.
11. **Mentor textbook passages:** restored 12 Dec 2026 by the Maintenance workflow (988 book passages, 83 concept notes; search returns book hits). The three leftover test accounts were deleted in the same run.

## References
* Corbett & Anderson (1995), Knowledge tracing. *User Modeling and User-Adapted Interaction* 4, 253–278.
* Pelánek (2016), Applications of the Elo rating system in adaptive educational systems. *Computers & Education* 98, 169–179.
* FSRS algorithm (v5 weights): https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm
* Duolingo Birdbrain: https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/
* Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
* Android REQUEST_INSTALL_PACKAGES: https://developer.android.com/reference/android/Manifest.permission#REQUEST_INSTALL_PACKAGES
* Sarvam API: https://docs.sarvam.ai

## 2026-12-26 · Offline Science preview

Checked on the feature branch from aee37e3 with artificial responses. See docs/SCIENCE-PREVIEW.md for scope and commands. The downloaded source package includes verification evidence in verification/.

- PASS · npm test · 99 passed, 2 skipped, 0 failed. Skips are the local PostgreSQL and private passage checks.
- PASS · npm run science and python3 test/science_mobile.py · offline Chrome completed 36 lessons, 12 challenge rounds and all settings for 12 labs. Checked 320×568, 360×740, 430×932 and 844×390 with larger text. Also checked mistake replay, independent first scores, question pause, profile reset and flashcard scheduling. Screens captured at 390×844 with 2x density.
- PASS · rive design/hexa --verify and rive inspect design/hexa --summary · 39 artboards, no problems. Rive CLI 1.16.0 rendered the original flat artwork and three 40-frame loops. The installed CLI session was signed out. No signed runtime .riv export.
- PASS · npm run science:apk, apksigner verify --verbose and aapt dump badging · Android 15 ARM64 emulator, package in.eazybee.app.science. Guest APK installed separately, launched, rendered the mascot, showed wrong and correct feedback and updated both poles in the magnet lab. A first force-stop exposed WebView write batching. The updated build recovered the last checked response after a force-stop approximately 350 ms after tapping Check, followed by a cold launch and Resume.
- NOT RUN · physical device, signed-in account, cloud, legacy account-creating visual suite, sync, AI and release checks. This is an offline development build. No measurements on real students.

## 26 December 2026 · Class 6 Science preview 4

Checked on the local feature branch with synthetic learners. The downloadable source archive includes test results and sample screens under verification/.

- PASS · npm test · 105 passed, 2 skipped, 0 failed. No private book index or local PostgreSQL instance was available for the two optional checks.
- PASS · npm run science and python3 test/science_mobile.py · offline Chrome completed all 36 lessons, 12 experiments and 12 challenges. Checks covered hints, saved retries, review scheduling, chapter progression, four viewport sizes and larger text.
- PASS · python3 test/science_motion.py · live animation playback, chapter search, lab filters, teacher preview and persistence, guided magnet explanation, 12 correct and 12 incorrect touch placements, keyboard access, reduced motion and synthetic spoken questions.
- PASS · rive design/hexa --verify and rive inspect design/hexa --summary · two artboards, 18 teacher animations, 36 lesson animations, no reported problems. The local editor export has an accompanying runtime file. The plan includes a startup splash on each new player.
- PASS · npm run science:apk, apksigner verify --verbose, aapt dump badging and emulator installation · version code 4, in.eazybee.app.science, Android 15 ARM64. Inspected teacher selection and switching on the final APK. Earlier preview builds also exercised touch predictions and missing voice services.
- PASS · browser voice integration on a private test session · a generated spoken question about drops on a cold glass received a Chapter 8 answer and audio playback. The microphone input was synthetic. All 144 packaged recordings decoded, totalling about 909 seconds.
- NOT RUN · physical phone microphone, iOS native build, signed-in school workflows, production services, release signing and publication. The online teacher can make mistakes. No classroom learning outcomes were measured.

## 26 December 2026 · Class 6 Science preview 5

- PASS · npm test · 106 passed, 0 failed, 2 skipped. The private book index and local PostgreSQL instance were unavailable.
- PASS · npm run science and python3 test/science_mobile.py · 36 lessons, 12 experiments and 12 chapter challenges completed in an offline mobile browser. Checked retry, resume, goal, reset and four large-text layouts.
- PASS · python3 test/science_motion.py · three separate browser sessions for conversation, touch and laboratory controls. Confirmed Rive frame changes, the response to a synthetic question, guided playback, each of 12 drag animations, 12 incorrect predictions, keyboard input, filters and reduced motion.
- PASS · python3 test/science_students.py · all six selectable students and five teacher previews, edited nickname escaping, distinct goals and checked answers, switch after reload, isolated reset, two Rive players on the same result screen, and five screen sizes up to 1100 × 820.
- PASS · Rive CLI verification and inspection · 4 artboards with 30 professor, 36 lesson, 12 learner and 15 workbench animations. No export errors or warnings. Each timeline runs for six seconds. All 240 bundled English speech clips decoded.
- PASS · Android 15 emulator · debug build version code 5, package in.eazybee.app.science. Verified the signature, installed, chose Kavi and Mira and checked both selections after a forced restart. Dragged sand to the wrong box, then to the correct one. Also dragged sugar to the dissolving box.
- NOT RUN · physical phone and microphone tests, native iOS, school sign-in, production deployment and release signing. This preview uses local profiles on a shared device. The live service was tested separately in the previous preview. The current browser suites block external requests.

## 26 December 2026 · Class 6 field club · local preview 6

- PASS · npm test · 110 passed. The two skipped checks require a private book index and local PostgreSQL.
- PASS · Offline Chrome · science_mobile.py completed 36 sections, 12 challenges and 12 labs without network requests. Four large-text layouts passed.
- PASS · science_students.py · six human avatars, five teachers, separate goals, profile reset, saved feedback and two-character celebration. Checked large text and reduced motion at five sizes.
- PASS · science_motion.py · twelve correct placements and twelve specific wrong-drop clues plus keyboard controls, lesson illustration playback, synthetic voice question and follow-ups.
- PASS · science_speech.py · open, varied and resting mouth positions for all five recorded greetings, return from flashcards, separate checks, and a 10-question request capped at six unlocked items.
- PASS · Blender 5.3.1 re-opened six scenes, five packed greetings and 240 speech actions. Active scenes had 8–16 distinct sampled jaw openings per teacher over 20 samples. Separate Rive project verified without errors or warnings.
- PASS · Android 15 emulator · signed development APK installed, selected Orbit, started playback, saw the incorrect sand hint, placed sand and sugar, and verified Orbit persisted across the updated APK installation.
- Live service billing, a physical microphone, physical phones and iOS installation were outside this verification run. Guest history stays on the device. No release, cloud submission or Git operation is required to open this build.

## 26 December 2026 · Class 6 adaptive lessons · local preview 7

- PASS · npm test · 120 passed. Two skipped checks need a private book index and local PostgreSQL. The shared server models and grading contract are unchanged.
- PASS · test/science-adaptive.test.mjs · simulated all 64 binary first-answer patterns in each of 36 lessons. Each path covered the lesson concepts, kept the answered prefix, used six distinct main prompts and offered zero to two different review prompts. Corrections left original scores, evidence and schedules intact.
- PASS · python3 test/science_routing.py · two offline test profiles answered the frog ordering question differently. A correct sequence led to a question about the changes in a froglet. Swapping stages led to a picture check in review. Verified topic-specific practice, separate progress and no textbook page labels in the captured screens.
- PASS · Mobile browser checks · science_mobile.py covered 36 lessons, 12 experiments and 12 challenges offline. science_students.py checked profile isolation, saved feedback and layouts. science_motion.py and science_speech.py checked labs, teacher voice and animation, mock conversation and practice options.
- PASS · Android 15 emulator · verified the development signature and installed preview 7 over preview 6. A saved four-question lesson resumed at its original feedback. A second student started a six-question lesson and received the investigation question after a correct first answer.
- PASS · python3 test/science_layout.py · 32 checks per configuration across eight viewport sizes in standard and larger text. The checks include all chapter paths, student profiles, 18-character names, seven-digit XP, question feedback, navigation and lesson controls. Confirmed the compact home, progress, switch student and edit screens on the Android emulator.
- Limits · These simulations test behaviour. The 166 new questions await subject-teacher review. There was no classroom pilot, physical phone test or live server calibration.

## 26 December 2026 · Web comparison lab and Pages

- PASS · npm test · 124 tests passed locally. Two checks need a private book index or PostgreSQL. The new tests cover both materials, key-free playback assets, the speech preparation request using a test transport and site navigation.
- PASS · npm run pages and python3 test/science_site.py · the two generated voice files played with mouth motion, both glasses held the correct outcome, nine viewports fit, and the app opened and returned to the lab. Tested reset, mute and reduced motion in a fresh browser.
- PASS · scripts/record-lab.py · 450 rendered frames at 30 fps, 1920 × 1080. Both narration tracks matched the MP3 files used by the website. The demo records playback of speech prepared in advance.
- Scope · No personal key, registration details, learner records or recordings of children are used for the lab. The public site does not enable API key setup. Manual school-account tests and a production Android release are outside this change.

## Class 6 Android 2.1 release candidate

- Passed the live [bank and teacher service check](https://github.com/karthiksreenivasanp/EazyBee/actions/runs/52453707735). Published 249 variants across 83 concepts. A temporary authenticated account read its concept state and variants, synced progress, transcribed sample speech and received a tutor answer and narration. Cleanup succeeded.
- Passed local `npm test` with 131 passes and two environment-dependent skips. The PostgreSQL migration suite also passed in [PR 21 CI](https://github.com/karthiksreenivasanp/EazyBee/actions/runs/52453592856). The adaptive tests use simulated answers across all 64 correct/incorrect patterns per lesson.
- Passed the local pre-signing package check with `node scripts/check-android.mjs dist/layout.zip 20100 2.1.0` using test configuration. The browser walkthrough used a mock account, selected Mira and Noor, chose a goal, answered three questions, opened chat and played the lab. The path fit widths of 320, 390, 430 and 820 CSS pixels.
- Blender exported 94 timelines and 240 speech tracks. Rive verified the editable project with zero errors and warnings. The release uses the canvas renderer with the generated actions and static reduced-motion artwork.
- Production signature verification and the in-place installation test follow the Android build. The public experiment retains two prepared audio clips. The signed course uses online speech.

## Class 6 Android 2.2 release candidate

- Local `npm test` passed 142 tests. Two environment checks require PostgreSQL in CI and the optional private book text fixture. The local packaging check passed for version 2.2.0 (20200). A simulated account completed the mobile browser walkthrough, including the starting check, labs and tutor screens.
- Ran 36 lessons with three response patterns across six simulated days per version. Both 2.1 and 2.2 produced 648 rounds, 3,888 main prompts and 708 separate corrections. Reachable variants increased from 249 to 498. No question ID appeared twice in a round. The replay test in `test/science-live.test.mjs` covers the same paths.
- In a two-question practice plan, all 83 concepts produced distinct second prompts after an unaided success, a hinted success and a miss. The 2.1 practice plan did not branch. Tests also cover scheduled questions, prerequisites, interrupted practice, isolated profiles, difficulty overrides, answer keys and delayed recall.
- These checks measure routing and coverage. The difficulty defaults are estimates. Classroom outcomes and teacher review of the new questions remain open. The shared predictor and school scoring are unchanged.
