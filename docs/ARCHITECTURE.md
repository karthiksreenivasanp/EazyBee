# EazyBee 2.0 architecture

## 1. System
```
Android app (Capacitor WebView, https://localhost)          Supabase (ap-northeast-1)
  public/*.js  ── publishable key ──►  PostgREST + RLS ──► Postgres (schema in supabase/migrations)
               ── user JWT ─────────►  RPC functions (SECURITY DEFINER): grading, mastery, Pots, lives, store, guardians
               ── user JWT ─────────►  Edge Function `ai` ──► Sarvam (key held as a function secret)
               ◄─ realtime ──────────  students / inventory / achievements changes
               ◄─ public Storage ────  tts/ (narration cache), releases/ (APK)
```
* Only the **publishable** key is in the app. Secret key, Sarvam key and the Management token live in `.env`
  (scripts) and Supabase secrets (edge function).
* Every table has RLS. Students can read their own rows; linked grown-ups can read a child's rows (`is_guardian_of`).
  Direct writes are revoked; profile fields and the review schedule (`item_memory`) have column-level grants pinned to
  `auth.uid()` by policy. Pots, lives, progress, mastery and purchases change only inside database functions.
* Answers are **graded on the server** (`eb_grade`) from the stored item; the client's own grading is only for instant
  feedback. `attempts.id` is a client UUID, so re-sent answers are ignored (idempotent outbox).

## 2. Accounts
* **Student:** the app makes a permanent ID `BEE-XXXX-XXXX` (Crockford base 32) and a synthetic login
  `bee-xxxx-xxxx@students.eazybee.app` + the child's password. No email or surname is collected.
* **Grown-up:** email + password (Google button appears when the Google provider is configured). Linking: the child's
  device shows a one-time 6-digit code (SHA-256 stored, 15-minute expiry, 5 failures per 15 minutes); the grown-up
  enters Student ID + code. Grown-ups can read, never edit, a child; they can unlink.

## 3. AI mentor (Edge Function `ai`)
| Route | What it does |
|---|---|
| `chat` | SSE stream. Detects the student's language (Sarvam text-LID, or the STT result for speech), builds context with **one** RPC `mentor_context` (student, lesson, concepts with mastery, open doubts, prerequisites + their mastery, top-5 book passages via Postgres full-text search with chapter/lesson boosts), prompts Prof. Hexa, streams tokens, then saves the question to `student_memory` (kind `doubt`). |
| `tts` | Bulbul v4 voice per language for Prof. Hexa; returns MP3 and caches it in Storage under `sha1(text, lang, voice, pitch, pace)`. |
| `stt` | Saaras v4 with `language_code=unknown` → transcript + detected language. |
| `check` | Spoken-answer check: deterministic key match first, LLM judge (JSON, temperature 0) only when unsure. |
| `resolve` | Marks doubts on a concept resolved only when server mastery ≥ 0.6. |
| `delete-account` | Deletes the user (cascades all rows). |

Grounding rules in the prompt: use only the retrieved book notes or certain Class-6 science, say "not sure, ask your
teacher" otherwise, no invented numbers, ≤ 60 words for speech, reply in the student's language and script. The client
marks answers with no retrieved passages as "Not in your book". Per-user daily limits (`ai_usage`): chat 120, TTS 600, STT 200, check 300.

Memory loop: doubt saved → included as "open doubts" in later prompts (follow-up mode asks about it) → resolved when the
student's mastery of that concept reaches 0.6 → grown-up report shows doubts and whether they are understood.

## 4. Voice and lip sync
Lesson lines are pre-made (293 clips, pace 0.92) and bundled in the APK (also in the public `tts` bucket); other lines
come from `tts`. Playback uses an `<audio>` element with `preservesPitch`, so the speed slider (0.75–1.25×) changes pace
without changing the voice. The mouth is driven every frame by a Web Audio analyser on that same audio (loudness →
open/closed, 2–5 kHz vs 0.3–2 kHz energy → spread vs round shapes), so it stays in sync at any speed, stops when audio
pauses, and never moves without sound. Music is ducked to 25 % while the mentor speaks; music, effects and voice have separate volumes.

## 5. Recommendation and adaptivity
* **Mastery (BKT)** per concept, server-side: slip 0.1, learn 0.15, prior 0.2; guess depends on question type
  (+0.3 if a hint was used, +0.1 for answers under 1.2 s).
* **Ability and difficulty (Elo-style Rasch):** P = σ(θ − b); steps shrink with answer counts.
* **Prediction for item choice:** p = σ(logit(P_BKT) + 0.5(θ − b)); practice picks items with p closest to 0.75,
  serving items from the student's last 3 practice rounds only when the pool has too few others (kept per student on
  the device; `practicePool` and `pickItems` in `public/models.js`).
* **Spaced repetition (FSRS-5, default weights)** for Recall cards, target retention 90 %, interval cap 180 days.
* **Unlocks (mastery, never Pots):** lessons in order at ≥ 60 %; chapter challenge after all its lessons; next chapter
  after the challenge ≥ 60 %; Term 2 after the Term 1 test ≥ 60 %.
* **Roadmap (home):** every step of a lesson is its own stop, in order: class → quiz → flashcards → hands-on task, and
  the chapter challenge ends the chapter (`pathSteps` in `public/models.js`). The quiz opens after the class (or if it
  was already tried); flashcards and the task open on the quiz pass. The next lesson still opens on the quiz pass
  alone, so flashcards and the task never hold anyone back. The bee stands on the first open stop; stops open their
  screens directly and finishing returns to the map. The lesson page (`#/lesson/<id>`) remains for links.
* **Next best activity:** ≥ 5 cards due → Recall; else weakest studied concept (< 0.5), routed to an unmastered
  prerequisite first using the knowledge graph (127 edges); else continue the path.
* **Placement check:** 6 adaptive questions (nearest difficulty to current θ); sets θ for difficulty only, unlocks nothing.
* **Simulated baseline:** `scripts/sim-learners.mjs` runs these models on synthetic students with known true knowledge
  and reports calibration, mastery gain per practice item, coverage, variety, repeats and pick time
  (`docs/rec-baseline.md`). A change to item choice or the learner model ships only if it beats this baseline there.
  The numbers are simulated, not learning outcomes.
* **Measuring effectiveness:** every answer stores the model's prediction (`p_pred`); the grown-up report shows the
  Brier score (calibration) once there are ≥ 10 answers. A simulated-learner test (clearly labelled) found no
  measurable gain of 75 %-targeting over random order in that simple simulation, so no effectiveness claim is made
  beyond calibration until real usage data exists.

## 6. Game economy (all server-side)
Pots: +1 per correct checked answer (once per item per day, ≤ 60/day); lesson pass +10, +5 per new star; chapter
challenge +25; term test +50; assignment +8; practice/Recall/flashcards (≥ 3 answers) +5 once per 4 h and +1 life;
Bee Dash ≤ 5 per run (needs ≥ 2 s per Pot) and ≤ 20/day. Lives: 5, −1 per wrong answer in graded tests, +1 per
30 min; at 0 lives graded answers still count for mastery and progress (no test is stopped), but they earn no Pots
until a life comes back (migration `20261212000001_lives_never_block.sql`). Store items:
hearts, hint packs, streak shields, costumes, Bee Dash themes; purchases are idempotent and cannot overspend.

## 7. Offline
Content bundle and lesson audio are inside the APK; newer bundles come from `content_meta`. Answers and finished
sessions go to a local outbox and are sent in order when online (retry on reconnect, app resume and every 30 s);
the server ignores duplicates.

## 8. Private distribution
`app_releases` (public read) lists the active APK with SHA-256 and size; the APK is in the public `releases` bucket.
The native `AppUpdater` plugin downloads over HTTPS with progress, verifies SHA-256 and that the APK is signed by the
same certificate as the installed app, asks for the "install unknown apps" permission when needed, and opens the
Android installer. Android requires the user to confirm every install.

## 9. Classroom flow (2.0.2)
For each idea: **talk** (Hexa centred says "Idea N: …") → **story** (Hexa steps away; the pixel story plays with each
teaching line) → **duo** (Hexa and the student side by side; quick check in the transcript panel; wrong answers get the
book's explanation and an optional AI re-explanation) → **recap** (pinned Remember note, spoken). Pause, Replay,
Back/Next and Ask work in every mode; the position is saved after each idea.

**Cinematic class (Dec 2026).** The world fills the screen edge to edge; the spoken line is a caption over the bottom of
the scene with the lesson's key words (its flashcard answers) in yellow; **Text** opens the full transcript. A camera
(`Scene` with `{ camera: true }`, `public/scene.js`) frames each story step before it plays: it zooms to the actors,
particle bursts, arrows and orbits of that step (up to 2.4×, never closer than a 64 × 40 window of the 160 × 100
board), keeps them clear of the idea tag and the caption, never shows past the board's sides, holds still while the
step plays, and moves in one 0.7 s eased move. Each backdrop has drifting ambient life (pollen, dust, sand, fireflies,
twinkling stars) and soft light (sun, window shaft, night vignette). Reduced motion: the camera cuts, ambient life is off.

Reference principles (Drive references; principles only, no characters, tiles or UI art copied):

| Video, time | Element | Finding (measured unless noted) | EazyBee |
|---|---|---|---|
| 01 garden clip, 0–5 s, 1080 × 1920 @ 30 fps | camera | holds still, then repositions in single moves of 2.7–7.7 % of frame height within 0.25–0.5 s while the character walks (phase correlation, 0.25 s steps) | camera holds per step, one 0.7 s eased move |
| 01, 0–5 s | layout | full-bleed top-down world, no frame round it; foreground trees overlap the action | world fills the screen; no stage frame |
| 04 Spellborne trailer, 2.5–55 s, 720 × 1280 | captions | white narration text over the scene in the lower-middle, key words in yellow (stills) | caption over the scene, key words in yellow |
| 02 Moonfrost trailer, 0–12 s and 51–57 s | ambient | fireflies and glowing motes drift in night and forest scenes; light tints the scene (stills) | ambient motes and light per backdrop |

## 10. Live remote config
`app_config` rows (`season`, `announcement`; `active`, `starts_at`, `ends_at`) are readable by everyone and streamed
by Realtime; the app applies only active rows inside their window, so switching on and off both reach open apps live.
See docs/LIVE-UPDATES.md.

## 11. Pixel skin (GBA-style restyle)
A visual layer on top of the unchanged screens. `index.html` loads `skin.css` after `style.css`; `app.js` calls
`installSkin()` once at boot.
* `public/gba.js`: pixel toolkit used everywhere below: colour ramps with hue-shifted `lighten`/`darken`, a `Pix`
  buffer (works in Node and the browser), `scale2x`, `shadeGrid` (3 tones, light from the top left), `toSVG` (one
  `<path>` per colour, crisp edges) and `toDataURL` (canvas PNG), plus WCAG `contrast()`.
* `public/pixel.js`: `px(name, size)` draws every 12×12 sprite as a shaded 24×24 SVG, or a hand-drawn `ART24` override;
  results are cached per name and size.
* `public/frames.js`: 9-slice window frames, button and state frames (`honey` selected, `leaf` right, `berry` wrong),
  chips and the dialogue frame, plus the ▶ cursor and ▼ "more" glyphs. `installSkin()` writes 24 CSS variables.
* `public/tiles.js`: screen tiles, stepping stones (open, done, locked, chapter hive) and ten classroom backdrops
  painted on a fixed 160×100 board; `scene.js` places the backdrop under the story actors and continues its edge
  colours into the letterbox. `public/trail.js` draws the dirt trail between the home path's stones.
* Motion lives only in `skin.css`: ▶/▼ selection pointer bob, current stone bob, two-step wrong-answer shake, 4-step
  screen fade and 6-step class iris. Reduced motion stops every one of them.
* Routes that wait on the server after a session (quiz, recall, class) register `leaving()` from `ui.js` and stop if
  the student has already moved to another screen, so a late reply cannot cover it.

## 12. Detailed lesson art, a living stage, music, and the mentor's knowledge base
* Art: `art/hd.mjs` draws 71 sprites (32×32, frames for animals) → `npm run art` → `public/hd-data.js`
  (palette + one character per pixel, 93 KB). `public/hdart.js` turns them into SVG (`artHTML`) for the stage,
  lesson header, recap card, flashcards and home path; anything without a detailed version uses the 24×24 icon.
* Stage: `env.js` works out where each actor really is in its backdrop (ground, floor, bench or shelf, in front of
  a wall, in the air, up a tree, under water or half in it, in space) and what kind of thing it is, and so how it
  idles: plants sway in one wind outdoors, fish swim and turn, frogs hop (their shadow stays down), birds perch or
  fly, washing swings on a line, things set on a bench keep still. `scene.js` puts the contact shadow on the real
  surface, shows submerged parts through the water, and plays the idle on a wrapper inside `.a-body` so it never
  fights story moves. Entrances follow the kind (plants grow up, things are set down, fliers fly in). The
  backdrop's own clouds, water glints and stars are painted on separate layers (`backdropLayers` in tiles.js)
  that drift, shimmer and twinkle; nothing extra is added. Each new scene opens with an iris.
  Story beats play stage sounds (clink, grow, splash, sparkle) and haptic taps (magnets, growth, shakes).
* Music: `songs.js` (compositions + `compile`) and `audio.js` (pulse, triangle and noise voices; `scheduleSong`
  also renders offline for tests). The router announces every screen (`eb-route`) and the app picks the song.
* APK: `build-apk.sh` bundles the app into one script with esbuild after writing config.js.
* Mentor knowledge: `kb_chunks` holds concept notes (`src = concept`) and the NCERT book in ~70-word passages
  (`src = book`, from kb/, which is not in the public repo). `scripts/kb.mjs` replaces each part only when it can
  be rebuilt, so publishing content from CI keeps the book. `kb_search` lets any word of the question match and
  weights rare words; the edge function translates non-English questions (Sarvam translate) for the search.

