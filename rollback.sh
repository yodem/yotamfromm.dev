#!/usr/bin/env bash
# Promote a chosen production deployment (vercel rollback <target>). Not run or rehearsed: running it deploys.
# The Vercel project lives in web/ (web/vercel.json).
#   ./rollback.sh --dry-run             print the commands only; calls no vercel, needs no go-ahead
#   ROLLBACK_GO_AHEAD=yes ./rollback.sh --to <deployment-url-or-id>
#                                       live: list recent production deployments, then roll back to the target
# A live run needs --to and ROLLBACK_GO_AHEAD=yes, set only after Yotam's go-ahead (each time).
set -euo pipefail
usage() { echo "usage: rollback.sh --dry-run | --to <deployment-url-or-id>" >&2; exit 2; }
DRY=0
TARGET=""
if [ "$#" -eq 1 ] && [ "$1" = "--dry-run" ]; then
  DRY=1
elif [ "$#" -eq 2 ] && [ "$1" = "--to" ] && [ -n "$2" ]; then
  TARGET="$2"
else
  usage
fi
if [ "$DRY" = 1 ]; then
  echo "would run: vercel ls --prod   (in web/)"
  echo "would run: vercel rollback \"<deployment>\""
  exit 0
fi
[ "${ROLLBACK_GO_AHEAD:-}" = "yes" ] || { echo "rollback: refused; set ROLLBACK_GO_AHEAD=yes after Yotam's go-ahead" >&2; exit 1; }
command -v vercel >/dev/null 2>&1 || { echo "rollback: missing tool vercel" >&2; exit 1; }
cd "$(git rev-parse --show-toplevel)/web"
echo "Recent production deployments:"
vercel ls --prod
vercel rollback "$TARGET"
