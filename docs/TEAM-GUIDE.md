# Team guide: change anything in EazyBee, safely

Every teammate can change any part of EazyBee (screens, lessons, characters, AI, game rules, the Android app) and
test it end to end with **their own backend and their own API keys**. Nothing reaches students until a pull request
is reviewed and merged. You never need the production keys.

## 1. Pick how deep you work

| Level | You get | You need | Time |
|---|---|---|---|
| **A. Browser only** | change screens, lessons, stories, styles; see them instantly | Node 22, Python 3 | 5 min |
| **B. Own sandbox backend** | also change the database, game rules, AI mentor, voices; your own accounts and data | a free Supabase project + a Sarvam AI key | 20 min |
| **C. Own test app on your phone** | install **EazyBee Dev** next to the real app, pointing at your sandbox | JDK 21 + Android SDK (or Android Studio) | 15 min |

## 2. Get the code (everyone)
```bash
git clone https://github.com/karthiksreenivasanp/EazyBee.git && cd EazyBee
npm ci
npm test                      # lesson + learning-model checks, all must pass
```
Ask the owner to add you as a collaborator (Write). Never commit `.env`, `public/config.js` or any key.

## 3. Level A: browser only
```bash
npm run dev                   # first run creates public/config.js and stops
```
Put a Supabase URL and **publishable** key in `public/config.js` (your sandbox from Level B, or the team dev values
the owner gives you), run `npm run dev` again and open http://localhost:8765. Edit files in `public/` or `content/`,
then reload the page. Lesson voices stream from the team's public voice cache (`audioBase` in the config).

Tips: Chrome DevTools → device toolbar → 360×780 to see a phone layout. Sign up a test student in the app; your
progress, Pots and answers live in whichever backend your config points to.

## 4. Level B: your own sandbox backend (your own APIs)
1. **Supabase:** create a free project at https://supabase.com (region near you). Then collect:
   - Project Settings → API Keys: **Publishable key** (`sb_publishable_…`) and a **Secret key** (`sb_secret_…`)
   - Project Settings → General: **Project ref** (the id in the URL)
   - Account → Access Tokens: a **personal access token** (`sbp_…`)
   - Authentication → Sign In / Providers → Email: turn **Confirm email** off for testing.
2. **Sarvam AI** (mentor chat, voice, listening): create a key at https://dashboard.sarvam.ai. In your Supabase
   project: Edge Functions → Secrets → add `SARVAM_API_KEY`.
3. **Fill `.env`** (copy from `.env.example`; only your sandbox values):
   ```
   SUPABASE_URL=https://<your-ref>.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   SUPABASE_ACCESS_TOKEN=sbp_...
   SUPABASE_PROJECT_REF=<your-ref>
   SARVAM_API_KEY=sk_...        # only needed for npm run audio
   ```
4. **Build your backend** (tables, security, game rules, AI function, all lessons):
   ```bash
   set -a; source .env; set +a
   npm run sandbox:setup
   ```
5. Point `public/config.js` at your sandbox (URL + publishable key) and `npm run dev`.
6. Optional extras:
   - `node scripts/pregen-v2.mjs` makes lesson voice clips in **your** bucket (uses your Sarvam credits). Not needed if
     you keep the shared `audioBase`.
   - AI grounding with the textbook: put the NCERT *Curiosity* chapter texts in `kb/fecu101.txt … fecu112.txt` and run
     `node scripts/seed-content.mjs 2` (not in Git for copyright reasons; the AI still works without it).
   - Live tests against your sandbox: `npm run test:cloud` (creates and deletes its own test users).

Your sandbox is yours: break it, reset it (`node scripts/migrate.mjs` on a fresh project), invite your own test users.

## 5. Level C: EazyBee Dev on your phone
```bash
set -a; source .env; set +a      # your sandbox values
node scripts/fetch-audio.mjs     # optional: bundle lesson voices for offline (downloads from the shared cache)
npm run apk:dev                  # → dist/EazyBee-dev.apk
```
Send `dist/EazyBee-dev.apk` to your phone and install it (allow installs from that app once). It installs as
**EazyBee Dev** (package `in.eazybee.app.dev`) next to the real EazyBee, never asks to update to the store version,
and needs no release key. Rebuild and reinstall to test new changes. Chrome → `chrome://inspect` shows its console
when the phone is connected by USB with USB debugging on.

## 6. What you can change, and where

| You want to change | Files | Check it with | Reaches students |
|---|---|---|---|
| Screens, layout, colours, fonts, animations | `public/style.css`, `public/app.js`, `public/learn.js`, `public/ui.js` | browser, `python3 test/e2e_v2.py` | next APK release |
| Classroom flow (talk / story / quick check / Remember) | `public/learn.js` (route `/class/:id`) | open a lesson class | next APK |
| Pixel stories and their animations | `content/concepts-*.mjs` (`story`), `public/scene.js` | `npm test` + open the class | content: next app start; engine: next APK |
| New pixel art, costumes | `public/sprites2.js`, `public/pixel.js` (12×12 grids; see 6a) | `npm test`, browser | next APK |
| Pixel look: window frames, screen tiles, stepping stones, class backdrops, cursor, motion | `public/frames.js`, `public/tiles.js`, `public/trail.js`, `public/skin.css` (see 6a) | `npm test`, `python3 test/visual.py` | next APK |
| Bee characters, faces, lip shapes | `public/bee.js`, `public/rig.js`, `design/rig.json` | browser | next APK |
| Lessons, questions, flashcards, quick checks | `content/index.mjs`, `content/concepts-*.mjs` | `npm test` | **next app start** after merge |
| Drag-and-drop tasks | `content/assign.mjs`, renderers in `public/questions.js` | open the task | content: next start |
| What Prof. Hexa says aloud | `teach`, `quick.why`, `sum` in `content/concepts-*.mjs` | then `node scripts/pregen-v2.mjs` (owner/maintainer) | next start |
| AI mentor: personality, rules, languages, voices | `supabase/functions/ai/index.ts` | your sandbox: `bash scripts/deploy-function.sh` | **immediately** after merge |
| Pots, lives, grading, store rules, security | new file in `supabase/migrations/` | your sandbox: `node scripts/migrate.mjs`, `npm run test:cloud` | **immediately** after merge |
| Store items, prices, seasonal costumes | rows in `store_items` (or a migration) | your sandbox Table Editor | live |
| Seasons, banners, announcements | rows in `app_config` | your sandbox Table Editor | **live in seconds** |
| Adaptive learning (BKT, Elo, FSRS, what to study next) | `public/models.js` (+ SQL in `submit_attempts`) | `npm test` (`test/models.test.mjs`) | next APK / migration |
| Android: icon, permissions, native updater | `scripts/android-assets.py`, `android-app/android/app/src/main/**` | `npm run apk:dev` | next APK |
| Download site | `site/` | open `site/index.html` | live after merge |
| Automation | `.github/workflows/` | the PR's Actions tab | after merge |

### 6a. The pixel skin (GBA-style look)
All art is drawn in code from small character grids, so there are no image files to edit. `public/skin.css` loads
after `style.css` and changes only how things look; no screen logic lives there.

* **Sprites** (`public/pixel.js` `ART`, `public/sprites2.js` `SPRITES`): draw a 12×12 grid with the palette letters at
  the top of `pixel.js` (`k` ink, `y` honey, `g` green, …; `.` is empty). `px(name, size)` upgrades it automatically to a
  shaded 24×24 (Scale2x, then light from the top left). Costumes worn by the bees use `{ flat: true }` and stay 12×12.
* **When the upgrade looks wrong** (thin diagonals turn into speckle): draw a 24×24 version and register it with
  `addArt24({ name: [ …24 rows of 24 letters… ] })`; it is drawn exactly as written. `check`, `cross` and `worm` are
  examples. `npm test` checks those three stay free of speckle.
* **Frames** (`public/frames.js` `FRAMES`): each frame is an 8×8 grid (`dlg` is 10×10) cut into a 9-slice; `installSkin()`
  turns every frame, glyph, tile and stone into a CSS variable (`--f-btn`, `--f-honey`, `--g-cursor`, `--t-grass`,
  `--stone-open`, …) that `skin.css` uses as `border-image` or background. One art pixel is 3 CSS pixels.
* **Tiles, stones and class backdrops** (`public/tiles.js`): 16×16 screen tiles, 21×21 stepping stones, and ten 160×100
  backdrops (`sky`, `class`, `lab`, `pond`, `desert`, `kitchen`, `farm`, `forest`, `night`, `space`). Keep each
  backdrop's horizon where `HORIZON` says; `test/skin.test.mjs` checks every cell is painted.
* **Layout rules** in `skin.css`: 16 px screen edges, spacing 4/8/12/16/24, button 56 px, controls 48, pills 40,
  chips 32; text stays Nunito, sized in `rem` so the in-app Text size setting scales it; contrast at least 4.5:1. Motion is stepped and slow, and **reduced motion** (the app
  setting) stops all of it; `python3 test/visual.py` checks this along with frames, clipping at 320 px with 130 % text,
  seasons and long Indian-language text.
* All art must be original. Do not copy sprites, tiles or frames from games or other apps.
* **Detailed lesson art** (`art/hd.mjs`): 71 lesson pictures (plants, animals, lab and kitchen things, space) are
  drawn in code at 32×32 with 5-tone ramps. After changing one, run `npm run art` to rebuild `public/hd-data.js`
  (the app ships that file, not the drawing code); `npm test` fails if you forget. Each sprite must keep its
  12×12 original's footprint (so stories stay aligned), be closed by its outline, use at most 16 colours and have
  no orphan pixels. Animals can list extra frames (`frog.anim = 'blink'`).
* **Where things are and how they move** (`public/env.js`): the lines of each backdrop (ground, water, floor, bench,
  shelves) and the kind of each picture (plant, hopper, crawler, swimmer, flyer, walker, sky body, light, washing,
  object) decide how an actor sits and idles. A new picture that is alive needs its kind added to `KIND`. Put story
  actors where they would really be: fish under the water line, land animals on land, things on a bench with
  their feet on it; `test/env.test.mjs` checks every story.
* **Moving backdrops** (`backdropLayers` in `public/tiles.js`): only the backdrop's own parts move: clouds drift,
  pond glints shimmer, stars twinkle. Only transform and opacity animate, so the stage stays at 60 fps.
* **Music** (`public/songs.js`): our own three songs (home, classroom, quiz) written as note names, 8 steps a bar,
  with a chord per bar. `npm test` checks key, range and bar length.


## 7. Send your change to the team
```bash
git switch main && git pull
git switch -c feat/short-name          # or fix/…, content/…, docs/…
# edit, test (npm test; browser; sandbox)
git add -A && git commit -m "feat: what it does"
git push -u origin feat/short-name
```
Open the link Git prints → **Create pull request**. Fill the template (what, type, screenshots for UI). Then:
1. **CI** runs the tests on your PR. Fix anything red and push again.
2. A reviewer approves (changes to `supabase/`, `.github/`, `android-app/` need the owner).
3. **Squash and merge**. After merge, the workflows deploy: lessons and server changes go live (after the owner
   approves the `production` deployment); app screens ship with the next **Android release** run.

## 8. Rules that keep students safe
- No keys, passwords, `.env`, `public/config.js`, keystores or textbook text in Git (CI blocks common key formats).
- Database changes are **new** migration files; never edit an applied one; keep Row Level Security on every table.
- Lesson text in our own words; check facts against NCERT *Curiosity*; child-safe content only.
- First names only; no new personal data without the owner's decision.
- Test on a 360 px wide screen and with Settings → Less motion.

## 9. FAQ
**Do I need the production keys?** No. Use your sandbox. Production keys live only in GitHub secrets.
**Can my branch break the live app?** No. Deploys run only from `main` after review, and wait for the owner's approval.
**The mentor says "no credits".** Your Sarvam key ran out; top it up or use another key in your sandbox's secrets.
**My lesson change doesn't show in the app.** Content comes from the backend your config points to: run
`node scripts/seed-content.mjs <new number>` on your sandbox, then reload.
**Can teammates share one sandbox?** Yes: share its URL and publishable key; each person signs up their own test students.
