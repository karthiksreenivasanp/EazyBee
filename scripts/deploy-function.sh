#!/usr/bin/env bash
# Deploys the AI edge function through the Supabase Management API (no Docker needed).
# Needs SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF. The Sarvam key is a function secret, set once in the dashboard.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SUPABASE_ACCESS_TOKEN:?}"; : "${SUPABASE_PROJECT_REF:?}"
curl -sf -X POST "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/functions/deploy?slug=ai" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  --form-string 'metadata={"name":"ai","entrypoint_path":"index.ts","verify_jwt":true}' \
  -F "file=@supabase/functions/ai/index.ts;filename=index.ts;type=application/typescript" | grep -o '"version":[0-9]*'
