# EazyBee Science Lab

What happens when you stir a spoonful of sugar into one glass of water and sand into another? Try both. Prof. Mira explains what you can see while the two glasses stay side by side.

[Try the experiment](https://study.karthiksreenivasanp.social/) · [Watch the 15-second recording](https://study.karthiksreenivasanp.social/mix-it-up.mp4) · [Open the Class 6 course](https://study.karthiksreenivasanp.social/science/) · [Get the Android release](https://study.karthiksreenivasanp.social/android.html)

## Try it locally

Use Node 22 or newer and Python 3. The demo works without a student account or a key.

```sh
npm ci
npm test
npm run pages
python3 -m http.server 8931 --bind 127.0.0.1 --directory dist/site
```

Open [the local lab](http://127.0.0.1:8931/), choose **Add sand**, then **Add sugar**. The speaker button mutes narration and the transcript stays visible. Try the opposite order or replay just one explanation. Choose **All lessons** to explore 36 lessons, 12 chapter challenges and a practice schedule stored on this device.

## What changed in December

EazyBee already had a Class 6 course, quizzes and voice support. The new work adds the interactive comparison, five voiced guides, animated Class 6 experiments, separate local learners and adaptive six-question lessons. A missed idea can return as a different question in a short review. See the [course guide](docs/SCIENCE-PREVIEW.md) for the selection rules and limitations.

**How the voice works.** The [speech preparation script](scripts/lab-voices.mjs) sends the two authored Chapter 6 explanations and Mira’s voice settings to Sarvam text-to-speech. It receives MP3 audio. The [lab](site/lab.js) plays the matching file on a tap, with the mouth movement timed to the recording. The public experiment uses prepared audio. It sends no student recordings and makes no paid request. The 15-second demo captures this playback.

To audition replacement clips, provide your own `SARVAM_API_KEY` through the local environment and run `node scripts/lab-voices.mjs`. This optional command makes two paid API requests and writes to `dist/lab-voices/`. Keep credentials outside the repository. After reviewing replacement clips, update the matching audio assets and rebuild the Blender speech tracks as described in the [course guide](docs/SCIENCE-PREVIEW.md#editable-animation).

## Android and school accounts

The existing sign-in, parent dashboard, signed Android releases and school account records are separate from the local guest profiles. The [download page](https://study.karthiksreenivasanp.social/android.html) includes the signing details and installation steps. The preview APK is a separate development build.

| Part | Where | Tech |
|---|---|---|
| App (UI, lessons player, games) | `public/` | Plain HTML/CSS/JS ES modules, no framework, no build step |
| Android shell + updater | `android-app/` | Capacitor 8, native `AppUpdaterPlugin.java` |
| Lessons, questions, stories, assignments | `content/` | JS data, validated by `test/content.test.mjs` |
| Database, security, game rules | `supabase/migrations/` | Postgres + Row Level Security + SQL functions |
| AI mentor, voice, listening | `supabase/functions/ai/` | Supabase Edge Function (Deno) → Sarvam AI |
| Science lab and download site | `site/` | GitHub Pages, reads the latest release live |
| Automation | `.github/workflows/` | CI, backend deploy, signed APK release, Pages |

## Run the school app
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
