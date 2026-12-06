## What changes
<!-- One or two sentences. Link the issue: Closes #123 -->

## Type
- [ ] App (public/, android-app/) → ships in the next APK, or live if only content/config
- [ ] Lessons / questions (content/) → live after merge (backend workflow)
- [ ] Database / server rules (supabase/migrations) → live after merge
- [ ] AI function (supabase/functions) → live after merge
- [ ] Docs / tooling

## Checklist
- [ ] `npm test` passes; ran the e2e or tried it in the browser for UI changes (screenshot below)
- [ ] New SQL is a **new** migration file (never edit an applied one) and keeps RLS on
- [ ] No keys, passwords or `.env` values in the diff
- [ ] Lesson text is our own words (no copied textbook paragraphs)

## Screenshots (UI changes)
