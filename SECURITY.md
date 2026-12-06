# Security

* The app contains only the Supabase **publishable** key. All data is protected by Row Level Security; privileged
  writes (Pots, lives, grading, purchases, grown-up links) happen only inside database functions.
* Secret keys live in GitHub Actions secrets and Supabase function secrets — never in code, issues or chat.
* If a key leaks: rotate it in the provider's dashboard first, then update the GitHub secret / Supabase secret.
* Report a vulnerability privately to the repository owner (GitHub → Security → Report a vulnerability), not in a public issue.
