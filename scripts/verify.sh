#!/usr/bin/env bash
# The single verify entry point. CI runs exactly this. Lint, type check, tests, build, in web/.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)/web"
echo "== lint (message keys, design tokens)"; npm run --silent check:messages; npm run --silent lint:tokens
echo "== type check"; npx tsc --noEmit
echo "== tests"; npx vitest run
echo "== build"; npm run --silent build
echo "verify: OK"
