#!/bin/sh
# Self-test for the drift and safety gates. Usage: sh scripts/test-gates.sh (from web/). Exit 0 only if every case behaves.
cd "$(dirname "$0")/.." || exit 2
fail=0
expect() { want=$1; shift; "$@" >/dev/null 2>&1; got=$?; [ "$got" = "$want" ] || { echo "FAIL ($got, want $want): $*"; fail=1; }; }
expect 0 python3 -I scripts/drift-compare.py tests/drift/baseline.fixture.json tests/drift/baseline.fixture.json
expect 1 python3 -I scripts/drift-compare.py tests/drift/baseline.fixture.json tests/drift/regressed.fixture.json
T=$(mktemp -d); echo '{}' > "$T/incomplete.json"
expect 2 python3 -I scripts/drift-compare.py tests/drift/baseline.fixture.json "$T/incomplete.json"
mkdir -p "$T/ok/en" "$T/ip/en" "$T/key/_next/static/chunks"
echo '<p>Hello</p>' > "$T/ok/en/index.html"; echo '<p>host 10.1.2.3</p>' > "$T/ip/en/index.html"
echo '<p>Hello</p>' > "$T/key/index.html"; echo 'x="AKIAABCDEFGHIJKLMNOP"' > "$T/key/_next/static/chunks/a.js"
expect 0 sh scripts/safety-scan.sh "$T/ok"; expect 1 sh scripts/safety-scan.sh "$T/ip"; expect 1 sh scripts/safety-scan.sh "$T/key"
expect 2 sh scripts/safety-scan.sh "$T/missing"
rm -rf "$T"
[ $fail = 0 ] && echo "gates ok: 7 cases"; exit $fail
