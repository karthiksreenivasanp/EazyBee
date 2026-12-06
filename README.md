# EazyBee 🐝

A pixel-art learning game for **CBSE Class 6 Science** (NCERT *Curiosity*, 12 chapters). Students learn with
Prof. Hexa in a live classroom (pixel stories, quick checks, raise-hand doubts in any Indian language), practise with
adaptive quizzes, review with Recall flashcards (FSRS), do drag-and-drop tasks, earn Pots and dress up their bee.
Grown-ups follow progress with the child's Student ID.

**Download the Android app:** https://www.karthiksreenivasanp.social/EazyBee/ (GitHub Pages; always the latest release)

| Part | Where | Tech |
|---|---|---|
| App (UI, lessons player, games) | `public/` | Plain HTML/CSS/JS ES modules, no framework, no build step |
| Android shell + updater | `android-app/` | Capacitor 8, native `AppUpdaterPlugin.java` |
| Lessons, questions, stories, assignments | `content/` | JS data, validated by `test/content.test.mjs` |
| Database, security, game rules | `supabase/migrations/` | Postgres + Row Level Security + SQL functions |
| AI mentor, voice, listening | `supabase/functions/ai/` | Supabase Edge Function (Deno) → Sarvam AI |
| Download site | `site/` | GitHub Pages, reads the latest release live |
| Automation | `.github/workflows/` | CI, backend deploy, signed APK release, Pages |

## Quick start
```bash
git clone https://github.com/karthiksreenivasanp/EazyBee.git && cd EazyBee
npm ci
npm test            # lesson + learning-model checks
npm run dev         # first run creates public/config.js: add a Supabase URL + publishable key, run again
                    # → http://localhost:8765
```
Team members: read **[docs/TEAM-GUIDE.md](docs/TEAM-GUIDE.md)**. It shows how to run your own sandbox backend with your
own API keys, install a side-by-side **EazyBee Dev** app on your phone, and what each part of the code controls.

## Docs
* [docs/TEAM-GUIDE.md](docs/TEAM-GUIDE.md): sandbox backend with your own keys, Dev app, what to change where
* [CONTRIBUTING.md](CONTRIBUTING.md): team workflow, branches, reviews, how to change lessons / app / server
* [docs/SETUP.md](docs/SETUP.md): full setup from zero, GitHub secrets, branch protection, Pages
* [docs/LIVE-UPDATES.md](docs/LIVE-UPDATES.md): what updates live without reinstalling, seasons, releases
* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): AI mentor, recommendation algorithms, security model
* [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md): test results, performance, known limits
* [SECURITY.md](SECURITY.md): keys and reporting problems

## License
No license has been chosen yet, so all rights are reserved by the repository owner. Add a `LICENSE` file before
accepting outside contributions. NCERT textbook text is **not** in this repository (see docs/SETUP.md → Knowledge base).
