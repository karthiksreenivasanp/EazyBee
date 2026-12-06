# Live updates, seasons and releases

Short answer: most changes reach students **without reinstalling**, and none of this needs Kubernetes.

## What updates live
| Change | How | Reaches open apps |
|---|---|---|
| Season theme, home banner, announcement | edit `app_config` rows (Supabase Table Editor or SQL) | within seconds (Realtime); measured 2.5 s |
| Store items, prices, seasonal costumes | rows in `store_items` (`active`, `sort`) | next time the Store opens |
| Lessons, questions, stories | merge to `content/` → `backend.yml` publishes a new bundle | next app start |
| Game rules, grading, security | new SQL migration → `backend.yml` | immediately |
| AI mentor behaviour | edit `supabase/functions/ai` → `backend.yml` | immediately |
| App screens, layout, new features | tag a release → `android-release.yml` → in-app update | after the student taps Update (Android always asks) |

### Running a season (example: Diwali week)
```sql
update app_config set active = true,
  starts_at = '2026-11-01T00:00:00+05:30', ends_at = '2026-11-08T00:00:00+05:30',
  value = '{"id":"diwali","banner":{"title":"Diwali Science Week","text":"Explore the materials around your home!","art":"sun","route":"/lesson/c6s1"}}'
where key = 'season';
```
Season ids with built-in themes: `monsoon`, `diwali`, `winter`, `summer`, `exam` (add more in `public/style.css` →
`html.season-<id>`). Switching `active` off is also live. `announcement` works the same way for a one-line notice.
Add seasonal costumes as `store_items` rows with `active = true` for the season and `false` after.

## Why not Kubernetes
Kubernetes runs your own server containers. EazyBee has none: the database, auth, realtime, storage and AI function are
managed by Supabase; the download site is GitHub Pages; builds run in GitHub Actions. Adding Kubernetes would add cost
and operations work without benefit at this scale. Reconsider only if you later move off Supabase to self-hosted servers.

## Possible next step: live updates of the app code itself
Screens and features are in the APK today. To change them without an APK, add an over-the-air web-bundle updater
(for example the open-source `@capgo/capacitor-updater` in self-hosted mode): CI uploads a zip of `public/` with its
SHA-256, the app downloads it, verifies it and switches on the next start, and can roll back. Native changes (new
permissions or plugins) would still need an APK. This is **not implemented yet**.
