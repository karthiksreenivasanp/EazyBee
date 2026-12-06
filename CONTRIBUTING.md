# Working on EazyBee as a team

New here? Start with [docs/TEAM-GUIDE.md](docs/TEAM-GUIDE.md): your own sandbox backend and API keys, the EazyBee Dev
app for your phone, and a map of what every part of the code changes.

## Branches and reviews
* `main` is always releasable. Nobody pushes to it directly (see docs/SETUP.md → branch protection).
* Work on a branch: `feat/<short-name>`, `fix/<short-name>`, `content/<chapter>-<what>`, `docs/<what>`.
* Open a pull request early (draft is fine). CI must pass and one reviewer must approve. Changes under `supabase/`,
  `.github/` and `android-app/` also need the code owner (`.github/CODEOWNERS`).
* Squash-merge with a clear title: `feat: pause button for the doubt chat`, `fix: …`, `content: …`, `docs: …`.
* Keep PRs small (one idea each). Rebase on `main` if CI says the branch is out of date.

```bash
git switch -c feat/my-change
# … edit, then:
npm test
git add -A && git commit -m "feat: what it does"
git push -u origin feat/my-change      # then open the PR on GitHub
```

## What happens after a merge
| You changed | What happens | Students see it |
|---|---|---|
| `content/**` (lessons, questions, stories) | `backend.yml` publishes a new content bundle | next app start, no update |
| `supabase/migrations/*.sql` | `backend.yml` applies new files in order | immediately |
| `supabase/functions/ai/**` | `backend.yml` redeploys the AI function | immediately |
| `site/**` | `pages.yml` redeploys the download site | immediately |
| `public/**`, `android-app/**` | ships with the next APK: a maintainer pushes a tag `vX.Y.Z` | after the in-app update |
| Season, banner, store items | edit rows in Supabase (`app_config`, `store_items`) — no code change | live, within seconds |

## How to …
**Fix or add a lesson question.** Edit the lesson in `content/` (questions live in each section's `quiz`, `cards`,
`assign`; ideas live in `content/concepts-*.mjs`). Write in your own words; check facts against NCERT *Curiosity*.
Run `npm test` (it checks every idea has a story, quick check and valid question ids). If you changed what Prof. Hexa
says (`teach`, `quick.why`, `sum`, idea names), a maintainer runs `node scripts/pregen-v2.mjs` to make the new voice clips.

**Change the app.** Edit `public/*.js` / `style.css`. Try it in the browser with `npm run dev`, and on your phone with `npm run apk:dev` (EazyBee Dev). For UI changes add
a screenshot to the PR, and test at 360 px width. Run `python3 test/e2e_v2.py` for big changes (uses the live dev
backend and creates/deletes its own test accounts).

**Change server rules (Pots, lives, grading, security).** Add a **new** file `supabase/migrations/<timestamp>_<name>.sql`.
Never edit a file that is already applied. Keep RLS on every table; privileged writes go through `security definer`
functions with `revoke … from public, anon, authenticated` and an explicit `grant`. Add a test to `test/cloud.test.mjs`.

**Add a store item or a season.** Insert a row in `store_items` (`kind`, `slot`, `price`, `art` = a sprite name from
`public/pixel.js` / `public/sprites2.js`). For a season, update `app_config` (see docs/LIVE-UPDATES.md).

**Release the Android app.** Bump nothing by hand: push a tag, e.g. `git tag v2.0.3 && git push origin v2.0.3`.
`android-release.yml` builds and signs the APK, attaches it to a GitHub Release and offers it to installed apps.

## Rules
* Never commit keys, passwords, `.env`, `public/config.js`, keystores or NCERT book text. CI blocks common key formats.
* Student privacy: first names only, no new personal data without a maintainer decision.
* Child-safe content only; the AI prompt rules in `supabase/functions/ai/index.ts` must keep grounding and safety lines.
