#!/usr/bin/env bash
# The end-of-turn hook. Runs `scripts/verify --fast` only when the changed and new (not ignored) files differ from
# the last state that passed. A failure stores nothing, so it runs again. The full `scripts/verify` still runs
# before a handover and before a merge.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# Clean tree: nothing to check.
if git diff --quiet && git diff --cached --quiet && [ -z "$(git ls-files -o --exclude-standard)" ]; then
  exit 0
fi

state() {
  git rev-parse HEAD
  git diff --binary --no-ext-diff --no-textconv HEAD | git hash-object --stdin  # hashed apart, so that a change
  git diff --binary --no-ext-diff --no-textconv --cached | git hash-object --stdin  # moving between them shows
  git ls-files -z -o --exclude-standard | while IFS= read -r -d '' f; do
    printf '%s\0' "$f"
    if [ -L "$f" ]; then
      readlink "$f"
    elif [ -f "$f" ]; then
      git hash-object --no-filters -- "$f"
      if [ -x "$f" ]; then echo x; fi
    fi
  done
}

STAMP="$(git rev-parse --git-path verify-if-changed.sum)"  # per worktree, never part of the tree
SUM="$(state | git hash-object --stdin)"
if [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$SUM" ]; then
  exit 0
fi

scripts/verify --fast
printf '%s\n' "$SUM" > "$STAMP"
