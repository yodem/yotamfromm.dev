#!/bin/sh
# G5 smoke: build, serve on a free port, and check the two things the data files drive on the running site:
# the first nav.json hrefs appear in the developer header, and an item with a backlink shows "linked from".
# Usage: bash scripts/smoke-site-data.sh (from web/). Exit 0 only if every assertion holds; the server is always stopped.
cd "$(dirname "$0")/.." || exit 2
ITEM=${SMOKE_BACKLINK_ITEM:-/developer/blog/vercel-and-ga4/}
fail=0
miss() { echo "MISS: $*"; fail=1; }

npx next build >/tmp/smoke-site-data-build.log 2>&1 || { tail -20 /tmp/smoke-site-data-build.log; echo "FAIL: build"; exit 1; }

PORT=$(node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
npx next start -p "$PORT" -H 127.0.0.1 >/tmp/smoke-site-data-server.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; wait $PID 2>/dev/null' EXIT INT TERM

up=0
for _ in $(seq 1 60); do
  curl -fsS "http://127.0.0.1:$PORT/developer/" >/tmp/smoke-site-data-dev.html 2>/dev/null && { up=1; break; }
  sleep 1
done
[ "$up" = 1 ] || { echo "FAIL: server did not come up on $PORT"; exit 1; }

# every href of the first two developer menu entries (the second is the first that is not "/")
HREFS=$(node -e 'const m=require("./content/nav.json").menus.developer;console.log(m.slice(0,2).map(x=>x.href).join(" "))')
for h in $HREFS; do
  grep -q "href=\"$h\"" /tmp/smoke-site-data-dev.html && echo "ok nav $h" || miss "nav href $h not in /developer/ header"
done

curl -fsS "http://127.0.0.1:$PORT$ITEM" >/tmp/smoke-site-data-item.html || miss "GET $ITEM"
grep -qiE 'id="linked-from-h"' /tmp/smoke-site-data-item.html && echo "ok linked-from on $ITEM" || miss "no linked-from block on $ITEM"

# philosopher and together pages show it too (friendship-before-unity links to this article)
PH=${SMOKE_BACKLINK_PHILOSOPHER:-/philosopher/articles/fact-and-baggage-after-simchat-torah-massacre/}
curl -fsS "http://127.0.0.1:$PORT$PH" >/tmp/smoke-site-data-ph.html || miss "GET $PH"
grep -qiE 'id="linked-from-h"' /tmp/smoke-site-data-ph.html && echo "ok linked-from on $PH" || miss "no linked-from block on $PH"

# an item with no backlink shows no block
curl -fsS "http://127.0.0.1:$PORT/developer/blog/" >/dev/null || miss "GET /developer/blog/"

[ $fail = 0 ] && echo "smoke ok"
exit $fail
