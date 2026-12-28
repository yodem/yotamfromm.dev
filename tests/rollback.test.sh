#!/usr/bin/env bash
# Tests for rollback.sh with a fake vercel on PATH. No network. Run: bash tests/rollback.test.sh
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
mkdir "$TMP/bin"
LOG="$TMP/calls.log"
printf '#!/usr/bin/env bash\necho "$*" >> "%s"\n' "$LOG" > "$TMP/bin/vercel"
chmod +x "$TMP/bin/vercel"
FAIL=0
run() { : > "$LOG"; env -u ROLLBACK_GO_AHEAD "$@" >/dev/null 2>&1; echo $?; }
check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: expected '$2' got '$3'"; FAIL=1; fi
}
R="$ROOT/rollback.sh"; P="PATH=$TMP/bin:$PATH"
check "unknown arg exits 2" 2 "$(run env "$P" "$R" --bogus)"
check "--to without value exits 2" 2 "$(run env "$P" "$R" --to)"
check "extra args exit 2" 2 "$(run env "$P" "$R" --dry-run extra)"
check "live without go-ahead exits 1" 1 "$(run env "$P" "$R" --to dpl_123)"
check "live without go-ahead: vercel not called" 0 "$(wc -l < "$LOG" | tr -d ' ')"
check "--dry-run exits 0" 0 "$(run env "$P" "$R" --dry-run)"
check "--dry-run: vercel not called" 0 "$(wc -l < "$LOG" | tr -d ' ')"
check "live with go-ahead exits 0" 0 "$(run env "$P" ROLLBACK_GO_AHEAD=yes "$R" --to dpl_123)"
check "live calls ls --prod then rollback dpl_123" "ls --prod|rollback dpl_123" "$(paste -sd'|' "$LOG")"
exit $FAIL
