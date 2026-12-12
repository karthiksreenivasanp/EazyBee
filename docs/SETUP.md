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
   Without a local copy: Actions → *Maintenance* → Run workflow, then approve it in `production`. It downloads the
   chapter PDFs on the runner (`scripts/fetch-kb.sh`), reloads the passages and can delete named test accounts.
7. Content: `SUPABASE_URL=… SUPABASE_SECRET_KEY=… node scripts/seed-content.mjs 1`
8. Narration audio (needs the Sarvam key): `node scripts/pregen-v2.mjs` (uploads to the `tts` bucket).

## 3. GitHub repository settings (owner)
**Secrets** (Settings → Secrets and variables → Actions → Secrets):

| Name | Used by |
|---|---|
| `SUPABASE_SECRET_KEY` | content publishing, release publishing, live tests |
| `SUPABASE_ACCESS_TOKEN` | migrations, AI function deploy |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 release.jks` of the release keystore |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | APK signing (alias `eazybee`) |

**Variables** (same page → Variables): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`.

**Environment** `production` (Settings → Environments): add yourself as required reviewer, so database deploys and
releases wait for approval.

**Branch protection** (Settings → Branches → Add rule for `main`): require a pull request, 1 approval, code-owner
review, status check `CI / test`, and up-to-date branches; block force pushes.

**Pages** (Settings → Pages): Source = **Deploy from a branch**, branch **gh-pages**, folder **/ (root)**. The
`pages.yml` workflow publishes `site/` to that branch on every change. With an account custom domain the site is at
`https://<your-domain>/EazyBee/`, otherwise `https://<owner>.github.io/EazyBee/`.

**Own domain for the download site** (the team uses `study.karthiksreenivasanp.social`, a subdomain of the
owner's portfolio domain `karthiksreenivasanp.social`):
1. At the domain registrar (name.com: My Domains → `karthiksreenivasanp.social` → DNS Records) add a record:
   Type `CNAME`, Host `study`, Answer `<owner>.github.io` (here `karthiksreenivasanp.github.io`), TTL 300.
   Leave the portfolio records alone: the four `A` records on the bare domain and the `www` CNAME.
2. GitHub → Settings → Secrets and variables → Actions → Variables: set `PAGES_DOMAIN` =
   `study.karthiksreenivasanp.social`, then Actions → Download site (GitHub Pages) → Run workflow. (The workflow
   writes the `CNAME` file, so later deploys keep the domain.)
3. Settings → Pages: the custom domain shows `study.karthiksreenivasanp.social`; when the DNS check passes, tick
   **Enforce HTTPS**.
4. Recommended: your GitHub account → Settings → Pages → **Add a domain** `karthiksreenivasanp.social`, add the TXT
   record it shows at the registrar, and click **Verify** so nobody else can claim it or its subdomains.
A subdomain can only be added under a domain you own: `study.<name>` needs `<name>` registered in your account first.

**Collaborators** (Settings → Collaborators): invite teammates with *Write* (they open PRs; merges need review).

## 4. Local config files (never committed)
* `.env` from `.env.example` (server/build machine only).
* `public/config.js` from `public/config.example.js` (publishable key only).
* `site/config.js` from `site/config.example.js` (only for previewing the download site locally).
