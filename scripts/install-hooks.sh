#!/usr/bin/env bash
# Point this clone at the tracked hooks (local config only, never global).
set -euo pipefail
git config core.hooksPath .githooks
echo "core.hooksPath = .githooks"
