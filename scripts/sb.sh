#!/usr/bin/env bash
# Tiny Supabase Management API helper (uses SUPABASE_ACCESS_TOKEN from the environment, never stored in the repo).
# Usage: scripts/sb.sh sql <file.sql | -c "select 1">
set -euo pipefail
REF=${SUPABASE_REF:-fjcrjyvgwvfubuzwctuz}
H="Authorization: Bearer ${SUPABASE_ACCESS_TOKEN:?set SUPABASE_ACCESS_TOKEN}"
case "$1" in
  sql) if [ "$2" = "-c" ]; then Q="$3"; else Q=$(cat "$2"); fi
       python3 -c 'import json,sys; print(json.dumps({"query": sys.stdin.read()}))' <<<"$Q" > /tmp/sbq.json
       curl -s -m 120 -H "$H" -H "Content-Type: application/json" -X POST "https://api.supabase.com/v1/projects/$REF/database/query" --data-binary @/tmp/sbq.json; echo ;;
  *) echo "unknown"; exit 1 ;;
esac
