#!/usr/bin/env bash
# Check the live site: each page below answers 200 with its text, and the home page names the expected commit
# (header x-site-commit). Reads only; sends nothing. Exit 0: all passed. Exit 1: something failed (printed).
#   scripts/live-check.sh [commit]     commit: 7 to 40 hex characters; default: the newest one on main at origin
# LIVE_URL points it at another address (to try the script itself).
set -uo pipefail
[ "$#" -le 1 ] || { echo "usage: live-check.sh [commit]"; exit 1; }
BASE="${LIVE_URL:-https://yotamfromm.dev}"; BASE="${BASE%/}"

want="${1:-}"
if [ -z "$want" ]; then
  want="$(git -C "$(dirname "${BASH_SOURCE[0]}")" ls-remote origin refs/heads/main | cut -f1)" || want=""
  [ -n "$want" ] || { echo "FAIL version: could not read the newest commit on main from origin"; exit 1; }
fi
want="${want,,}"
[[ "$want" =~ ^[0-9a-f]{7,40}$ ]] || { echo "FAIL version: not a commit: $want"; exit 1; }

tmp="$(mktemp -d)" || exit 1
trap 'rm -rf "$tmp"' EXIT
fail=0

# page <path> <text that must be on it>
page() {
  local code
  : > "$tmp/headers"; : > "$tmp/body"
  code="$(curl -sS -o "$tmp/body" -D "$tmp/headers" -w '%{http_code}' --max-time 30 "$BASE$1")" || code=000
  if [ "$code" != 200 ]; then echo "FAIL $1 (status $code)"; fail=1
  elif ! grep -qF -- "$2" "$tmp/body"; then echo "FAIL $1 (text missing: $2)"; fail=1
  else echo "PASS $1"
  fi
}

page / '<title>יותם פרום'
live="$(tr -d '\r' < "$tmp/headers" | awk -F': *' 'tolower($1) == "x-site-commit" { print tolower($2) }')"
if [ -z "$live" ]; then
  echo "FAIL version: no x-site-commit header on / (the site may work; the build did not add the header)"; fail=1
elif [[ "$live" != "$want"* ]]; then
  echo "FAIL version: live is $live, expected $want (Vercel skips a commit that changes only docs and the like)"; fail=1
else
  echo "PASS version $live"
fi

page /developer/ '<title>Developer | Yotam Fromm</title>'
page /developer/blog/ '<title>Blog | Yotam Fromm</title>'
page /philosopher/ '<title>פילוסוף | יותם פרום</title>'
page /together/ '<title>יחד | יותם פרום</title>'
page /robots.txt 'Disallow: /admin'
page /sitemap.xml '<urlset'
page /llms.txt '# יותם פרום'
exit "$fail"
