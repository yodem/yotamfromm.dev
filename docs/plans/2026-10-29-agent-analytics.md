# Agent-aware analytics and a bigger agents icon: plan

Base: `7599142`. Execution: solo, inline (the two halves both edit `GuideAvatar.tsx` and `AgentRows.tsx`).

**Goal (Yotam, 2026-10-29):** analytics cover all clicks and scrolls on the site, above all the agent actions (export,
download, copy, open in Claude/ChatGPT, the avatar menu); the corner agents icon is bigger; a tooltip reminds visitors it
exists and each visitor can turn the tooltip off.

## What exists today
- `gaEvent` (`web/src/lib/analytics/ga-events.ts`) is the one sender: consent-gated, page context on every event, no PII,
  never throws. Events today: `article_progress`, `article_complete`, `sign_up`, `generate_lead`, `comment_submit`,
  `share`, `file_download`, `rss_click`.
- The corner avatar (`guide/GuideAvatar.tsx`) opens the agent rows (`export/AgentRows.tsx`). Those rows send **no** events
  there; the contents-column block and the export panel send `share`/`file_download` only for some actions.
- GA4's own enhanced measurement may already record outbound clicks, downloads and 90% scrolls; nothing records the rest.

## Design
**Events** (all through `gaEvent`, so nothing before consent; existing event names stay for continuity):

| Event | Params | Fires |
|---|---|---|
| `agent_action` | `action` (copy_page, view_md, open_llms, copy_llms_link, open_claude, open_chatgpt, download_docx, copy_agent_line, download_md/txt/docx/pdf), `source` (avatar, contents_block, export_panel) | every agent action from any of the three surfaces |
| `agent_menu` | `action` (open, close), `source` | the avatar menu opens/closes |
| `agent_tip` | `action` (shown, close, turn_off, open_menu) | the tooltip |
| `ui_click` | `click_type` (internal_link, external_link, download, mailto, button), `click_target`, `click_section` (header, nav, main, aside, footer, other) | one delegated listener: any click on a link or button |
| `scroll_depth` | `percent` (25, 50, 75, 100) | once per page view per milestone, whole page (articles keep `article_progress`) |

- `click_target` is never raw text: a `data-ga-label` when the element has one, else the link's path (internal) or host
  (external), else the button's `aria-label` capped at 40 characters. Nothing from inputs, textareas, the comment
  list or admin pages; no emails; values ≤ 100 characters (the existing rule).
- The listener and the scroll tracker live in `AnalyticsClient` next to the RSS listener, and reset on route change.
- The pure parts (classifying a click, the scroll milestone state machine) live in `lib/analytics/click-map.ts` and
  `scroll-depth.ts`, node-tested like `read-depth.ts`.

**Avatar and tooltip**
- Toggle size from `var(--tap)` (44px) to 64px on desktop and 56px on phones (new tokens in `tokens.css` and
  `DESIGN.md`, so the token gate stays green); the footer padding and the panel offset follow.
- Tooltip: a small bubble beside the avatar, a `role="note"` with a name, the agents' one-line reminder, and two buttons:
  "Got it" (closes for this browser session) and "Do not remind me" (off for good, in `localStorage` via
  `guideState.ts`). It also closes when the menu is opened. Shows after a short delay, never over the open menu, never
  with `prefers-reduced-motion` animation, and not on admin pages. Copy in Hebrew and English in the message catalogues.

## Steps (each: checks; model = Opus for me, I build inline)
1. **Click map and scroll tracker (pure).** `click-map.ts`, `scroll-depth.ts`, tests.
   - `npx vitest run tests/unit/click-map.test.ts tests/unit/scroll-depth.test.ts` (more than 0 tests collected)
   - the tests cover: a link in a form-free page, an external link, a mailto, a download, a button, a comment-area click (sends nothing), a label over 100 characters (cut), milestones once each and ascending.
2. **Wire the listeners** in `AnalyticsClient`: delegated click, scroll tracker, route-change reset.
   - `cd web && npx tsc --noEmit` exits 0
   - `npx vitest run tests/unit/analytics.test.ts` passes, with a new case that nothing is sent without consent.
3. **Instrument the agent surfaces.** `AgentRows` takes a `source` and reports each action; `GuideAvatar` reports open/close; `ExportPanelClient` and `AgentActions` pass their source; the existing `share`/`file_download` events stay.
   - `npx vitest run tests/unit/agent-block.test.tsx tests/unit/guide-avatar.test.tsx` passes with new asserts: each row's action name and source.
4. **Bigger avatar and the tooltip.** CSS tokens, `GuideAvatar` tooltip, copy in `messages/he.json` and `en.json`, `guideState` key.
   - `node scripts/check-tokens.mjs` exits 0
   - a render test: the tip is absent when the key is set, present otherwise, and "Do not remind me" writes the key
   - `manual`: screenshot of the corner at desktop and 375px width.
5. **Docs.** `docs/setup/ga4.md`: the events table and the custom dimensions to register in GA4 (`agent_action`, `source`, `click_target`, `click_type`, `click_section`; `percent` exists).
   - `grep -E "agent_action" docs/setup/ga4.md` exits 0
6. **Verify and review.**
   - full `npx vitest run --maxWorkers=3`, `tsc`, `check-tokens`
   - a local browser run with consent granted: open the menu, click each row, scroll; read `dataLayer` and list the events (expect agent_action ×N, agent_menu, ui_click, scroll_depth)
   - `/code-review-x --base 7599142`; fix CRITICAL/HIGH only.

## Publish
Nothing is pushed or deployed until Yotam says so. GA4 needs the new parameters registered as custom dimensions before
they appear in reports (a few clicks in GA4 Admin → Custom definitions, under his personal account); I can do it in the
browser with him after deploy.

## Defaults to confirm
1. Tooltip shows once per browser session until "Do not remind me" is pressed.
2. Avatar 64px desktop / 56px phone.
3. Labels for clicks use a path or a fixed label, never visible text from forms or comments.
4. `scroll_depth` for the whole site, in addition to the article-only events.
