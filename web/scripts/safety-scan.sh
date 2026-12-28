#!/bin/sh
# Public-safety gate for a Next.js export. Usage: sh safety-scan.sh <export dir>
# 1) Content (every file except _next/static framework chunks), parsed to visible text and attribute values, one
#    run per line (extract-text.py), so line-based patterns match within one run: full safety-patterns.txt.
# 2) Everything, chunks included: the secret-format patterns only (keys, tokens, private keys).
# Exit 0 clean, 1 hits, 2 invalid. Fails closed.
set -u
[ $# -eq 1 ] && [ -d "$1" ] || { echo "usage: safety-scan.sh <export dir>" >&2; exit 2; }
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=$(cd "$1" && pwd)
TMP=$(mktemp -d) || exit 2
trap 'rm -rf "$TMP"' EXIT
python3 -I "$HERE/extract-text.py" "$SRC" "$TMP/content" >/dev/null || exit 2
sh "$HERE/safety-check.sh" "$TMP/content"; c1=$?
printf '%s\n' 'BEGIN [A-Z ]*PRIVATE KEY' 'sk-[A-Za-z0-9_-]{16,}' 'gh[pousr]_[A-Za-z0-9]{20,}' 'github_pat_[A-Za-z0-9_]{20,}' \
  'AKIA[0-9A-Z]{16}' 'xox[bpas]-' 'AIza[0-9A-Za-z_-]{20,}' | grep -x -F -f - "$HERE/safety-patterns.txt" > "$TMP/secret-pats"
[ "$(grep -c . "$TMP/secret-pats")" -eq 7 ] || { echo "safety-scan: invalid: secret patterns missing from safety-patterns.txt" >&2; exit 2; }
grep -r -l -I -E -f "$TMP/secret-pats" "$SRC"; s=$?
case $s in 0) echo "safety-scan: secret-format hit (files above)" >&2; c2=1 ;; 1) echo "safety-scan: secrets clean"; c2=0 ;; *) c2=2 ;; esac
[ $c1 -eq 2 ] || [ $c2 -eq 2 ] && exit 2
[ $c1 -eq 0 ] && [ $c2 -eq 0 ] && exit 0
exit 1
