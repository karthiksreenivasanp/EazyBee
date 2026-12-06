# Setup from zero

## 1. Tools
Node 22+, Python 3.11+ with `pip install playwright && playwright install chromium` (for e2e tests), and for APK builds
JDK 21, Android SDK (`ANDROID_HOME`), ffmpeg.

## 2. Supabase project
1. Create a project (Postgres 17). Note the **project ref**, the **URL**, the **publishable key** and a **secret key**
   (Project Settings → API keys) and create a **personal access token** (Account → Access tokens).
2. Apply the schema: `SUPABASE_PROJECT_REF=… SUPABASE_ACCESS_TOKEN=… node scripts/migrate.mjs`
3. Auth → Providers: Email on. Until you configure custom SMTP, turn on auto-confirm (the built-in mailer only sends
   to project members). For Google sign-in add the Google OAuth client ID/secret and the redirect URL `in.eazybee.app://auth`.
4. Edge Functions → Secrets: add `SARVAM_API_KEY`. Deploy the function: `bash scripts/deploy-function.sh`.
5. Storage buckets `releases` and `tts` are created by the migrations (public read).
6. Knowledge base (AI grounding, server-only): put the NCERT *Curiosity* chapter texts in `kb/fecu101.txt … fecu112.txt`
   (download the chapter PDFs from ncert.nic.in, convert with `pdftotext`). They are **not** committed (copyright).
7. Content: `SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/seed-content.mjs 1`
8. Narration audio (needs the Sarvam key): `node scripts/pregen-v2.mjs` (uploads to the `tts` bucket).

## 3. GitHub repository settings (owner)
**Secrets** go in the **production environment** (Settings → Environments → production → Environment secrets),
not in Repository secrets. Only workflows that run from `main` and that you approve can read them, so collaborators
with Write access cannot read them by pushing a modified workflow on a branch:

| Name | Used by |
|---|---|
| `SUPABASE_SECRET_KEY` | content publishing, release publishing, live tests |
| `SUPABASE_ACCESS_TOKEN` | migrations, AI function deploy |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.jks` of the release keystore |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | APK signing (alias `eazybee`) |

**Variables** (same page → Variables): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`.

**Environment** `production` (Settings → Environments): add yourself as required reviewer and set Deployment
branches to `main` only, so database deploys and releases wait for your approval and run only from `main`.

**Branch protection** (Settings → Branches → Add rule for `main`): require a pull request, 1 approval, code-owner
review, status check `CI / test`, and up-to-date branches; block force pushes.

**Pages** (Settings → Pages): Source = **Deploy from a branch**, branch **gh-pages**, folder **/ (root)**. The
`pages.yml` workflow publishes `site/` to that branch on every change. With an account custom domain the site is at
`https://<your-domain>/EazyBee/`, otherwise `https://<owner>.github.io/EazyBee/`.

**Collaborators** (Settings → Collaborators): optional. The repo is public, so anyone can fork it and open a pull
request. Give core teammates *Write* so they can push branches here and CI runs without your approval; give
occasional helpers *Triage* or nothing (they use a fork). Nobody needs access to your Supabase project, Sarvam
account or signing key: each person uses their own sandbox (docs/TEAM-GUIDE.md).

## 4. Local config files (never committed)
* `.env` from `.env.example` (server/build machine only).
* `public/config.js` from `public/config.example.js` (publishable key only).
* `site/config.js` from `site/config.example.js` (only for previewing the download site locally).
