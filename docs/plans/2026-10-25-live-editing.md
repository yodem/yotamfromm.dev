# Live editing: admin saves commit to GitHub

**Goal.** Edit content from the live admin at https://yotamfromm.dev/admin/ from any device. Each save becomes one
commit on `yodem/yotam-site` `main`; Vercel (git-connected, production branch `main`) redeploys, and the change is
live in about 1–2 minutes. Local dev and the e2e stub keep writing files exactly as today.

**Base.** `565158a` (main). Execution: subagent-driven, one step at a time.

## Design

- **Port.** `src/lib/content-store/` exports `ContentStore`:
  `read(path) → string | Buffer | null`, `exists(path)`, `list(dir)`, and `commit(changes, message)` where
  `changes` is `{ path, content: string | Buffer | null }[]` (`null` = delete). Paths are repo-relative under
  `web/content/` and `web/public/media/`; anything else is rejected.
- **Local store** (`local.ts`): today's behaviour on `fs` (atomic tmp + rename, mkdir -p). `commit` applies the
  changes in order; the message is ignored.
- **GitHub store** (`github.ts`): GitHub REST with `fetch`, no new dependency. Reads come from the branch head (not
  the deployed bundle, which can be up to one deploy behind). `commit` = blobs → tree (base = head tree) → commit →
  `PATCH refs/heads/main` with `force: false`; on 422 (ref moved) re-read and retry once, then fail with
  `{ error: "conflict" }`. One admin action = one commit. Message: `content(admin): <action> <mode>/<slug>`.
- **Selection** (`index.ts`): GitHub store when `CONTENT_GITHUB_TOKEN` and `CONTENT_GITHUB_REPO` are set and
  `VERCEL` is set; otherwise local. `isEditorEnabled()` becomes: stub, or `next dev` off Vercel, or the GitHub store
  is configured. Admin auth is unchanged (`ADMIN_GITHUB_ID` only); the token never reaches the browser.
- **Callers refactored onto the port, behaviour unchanged:** `lib/editor.ts` (`saveItem`, `syncCover`),
  `lib/cms/editor/save.ts`, `lib/cms/editor/media.ts`, `lib/cms/bulk.ts`, `lib/topics/store.ts`.
- **Admin feedback.** After a GitHub save the response carries `{ commit: { sha, url } }`; the editor shows "Saved.
  Live in about 2 minutes" with the commit link. No polling.
- **Safety.** The public-safety scan (`scripts/safety-patterns.txt`) is NOT part of `npm run build`: it runs in the
  admin before a publish (editor save with status published, bulk publish), so a draft or a hand-pushed commit is not
  scanned. What the build does check: `prebuild` (message keys, design tokens), the type check, and prerendering,
  which loads every content item through the `ContentItem` schema. A commit that fails those fails its build, and
  Vercel keeps serving the last good deployment. (Corrected in review round 1.) The token is a fine-grained PAT: repo
  `yodem/yotam-site` only, Contents read/write, 1-year expiry. It lives only in Vercel env (production).

## Steps

### 1. Port + local store, callers refactored (refactor) — model: sonnet
Files: `web/src/lib/content-store/{index,local,types}.ts`, the five callers, their tests.
Checks:
- `cd web && npx tsc --noEmit`
- `cd web && npx vitest run --testTimeout=60000 2>&1 | grep -E "Tests .*passed" && ! npx vitest run --testTimeout=60000 2>&1 | grep -qE "[0-9]+ failed"`
- `test "$(grep -rlE 'fs\.(writeFile|rename|unlink|copyFile|rm)(Sync)?\(' web/src/lib/editor.ts web/src/lib/cms/editor/save.ts web/src/lib/cms/editor/media.ts web/src/lib/cms/bulk.ts web/src/lib/topics/store.ts | wc -l)" -eq 0`
- `test "$(git diff 565158a -- web | grep -cE '^-[[:space:]]*(it|test)\(')" -eq 0` (no test removed)

### 2. GitHub store — model: sonnet
Files: `web/src/lib/content-store/github.ts`, `web/tests/unit/content-store-github.test.ts`.
Checks:
- `cd web && npx vitest run tests/unit/content-store-github.test.ts` shows ≥ 8 tests passing, covering: read hit/miss,
  one commit for a multi-file change, binary blob (base64), delete, path outside the allowlist rejected, ref-moved
  retry succeeds, second conflict returns `conflict`, token absent from every thrown error and log line.
- `cd web && npx tsc --noEmit`
- `! grep -rnE "console\.(log|info|debug)" web/src/lib/content-store/github.ts`

### 3. Wiring + admin feedback — model: sonnet
Files: `web/src/lib/content-store/index.ts`, `web/src/lib/editor.ts` (`isEditorEnabled`), the save routes' JSON, the
editor's saved-state UI, `web/.env.example`, `docs/setup/publishing.md`.
Checks:
- `cd web && npx vitest run --testTimeout=60000` — full suite passes, > 1358 tests.
- `cd web && npm run build` exits 0.
- `grep -q "CONTENT_GITHUB_TOKEN" web/.env.example && grep -q "CONTENT_GITHUB_REPO" web/.env.example`
- a unit test asserts `isEditorEnabled()` is false on Vercel without the token and true with it.

### 4. Token + deploy + live run — model: opus (lead)
- Yotam creates the fine-grained PAT (only he can); it is piped into Vercel `CONTENT_GITHUB_TOKEN` (production) with
  `CONTENT_GITHUB_REPO=yodem/yotam-site`; never printed.
- Push to `main` → Vercel deploys.
Checks:
- `manual`: in the live admin, change the summary of one **draft** item and save → a `content(admin): …` commit
  appears on `main` → the deploy reaches READY → the admin shows the new summary. Then revert the summary the same
  way. Production public pages are unchanged (draft).
- `curl -s -o /dev/null -w '%{http_code}' https://yotamfromm.dev/` prints 200 after both deploys.
- `curl -s https://yotamfromm.dev/api/admin/items/ -X POST` without a session → 401.

### 5. Review (stage 8) — `/code-review-x --base 565158a`, second lens: security (it touches a write token).

## Out of scope
Moving content to a database; instant (sub-minute) publishing; editing from the public site; multi-user editing.
