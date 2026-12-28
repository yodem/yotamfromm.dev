#!/bin/sh
# Public-safety grep over a directory (the built site). Usage: sh scripts/safety-check.sh <dir>
# Exit 0: clean. Exit 1: hits, printed as file:line:text. Exit 2: invalid (bad dir, no files, or grep error).
# Fails closed: any grep error is "invalid", never "clean". Patterns: scripts/safety-patterns.txt.

if [ $# -ne 1 ]; then
  echo "usage: safety-check.sh <dir>" >&2
  exit 2
fi
DIR=$1
PATS="$(cd "$(dirname "$0")" && pwd)/safety-patterns.txt"

if [ ! -d "$DIR" ]; then
  echo "safety-check: invalid: '$DIR' is not a directory" >&2
  exit 2
fi
if [ ! -r "$PATS" ]; then
  echo "safety-check: invalid: pattern file missing: $PATS" >&2
  exit 2
fi
COUNT=$(find "$DIR" -type f | wc -l | tr -d ' ')
if [ "$COUNT" -eq 0 ]; then
  echo "safety-check: invalid: no files under '$DIR'" >&2
  exit 2
fi

NPATS=$(grep -c -v -e '^#' -e '^[[:space:]]*$' "$PATS")
if [ "$NPATS" -lt 1 ]; then
  echo "safety-check: invalid: no patterns in $PATS" >&2
  exit 2
fi

# Every file is scanned except binaries (-I); SVG and other text assets are included.
# grep exits 0 on a hit, 1 on none, 2 on any error (unreadable file, bad pattern).
# A hit whose line (trimmed) is exactly an entry of safety-allow.txt is a reader placeholder and is dropped (r12).
ALLOW="$(cd "$(dirname "$0")" && pwd)/safety-allow.txt"
if [ -e "$ALLOW" ] && { [ ! -f "$ALLOW" ] || [ ! -r "$ALLOW" ]; }; then
  echo "safety-check: invalid: allowlist is not a readable file: $ALLOW" >&2
  exit 2
fi
[ -e "$ALLOW" ] || ALLOW=/dev/null
HITS=$(grep -v -e '^#' -e '^[[:space:]]*$' "$PATS" | grep -r -n -i -I -E -f /dev/stdin "$DIR")
status=$?
if [ $status -eq 0 ]; then
  HITS=$(printf '%s\n' "$HITS" | awk -v A="$ALLOW" '
    BEGIN { while ((getline l < A) > 0) { gsub(/^[[:space:]]+|[[:space:]]+$/, "", l); if (l != "" && l !~ /^#/) ok[l] = 1 } }
    { t = $0; sub(/^[^:]*:[0-9]+:/, "", t); gsub(/^[[:space:]]+|[[:space:]]+$/, "", t); if (!(t in ok)) print }') || {
    echo "safety-check: invalid: allowlist filter failed" >&2; exit 2; }
  [ -n "$HITS" ] || status=1
  [ -n "$HITS" ] && printf '%s\n' "$HITS"
fi
case $status in
  0) echo "safety-check: hits found in $DIR ($COUNT files)" >&2; exit 1 ;;
  1) echo "safety-check: clean ($COUNT files)"; exit 0 ;;
  *) echo "safety-check: invalid: grep failed (exit $status)" >&2; exit 2 ;;
esac
