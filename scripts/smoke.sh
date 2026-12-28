#!/usr/bin/env bash
# Preview smoke: PREVIEW_URL (or $1) must answer 200 on the key pages.
set -euo pipefail
BASE="${PREVIEW_URL:-${1:-}}"; [ -n "$BASE" ] || { echo "smoke: set PREVIEW_URL"; exit 2; }
BASE="${BASE%/}"; fail=0
# Vercel deployment protection can need a bypass token; read it from env only, never print it.
hdr=(); [ -n "${VERCEL_AUTOMATION_BYPASS_SECRET:-}" ] && hdr=(-H "x-vercel-protection-bypass: $VERCEL_AUTOMATION_BYPASS_SECRET")
for p in / /robots.txt /sitemap.xml /llms.txt; do
  code=$(curl -sL -o /dev/null -w '%{http_code}' --max-time 30 ${hdr[@]+"${hdr[@]}"} "$BASE$p" || echo 000)
  if [ "$code" = 200 ]; then echo "PASS $p"; else echo "FAIL $p ($code)"; fail=1; fi
done
exit $fail
