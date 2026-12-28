# Outline: unattended-ai-jobs

Approval: Yotam delegated this run on 2026-11-29 ("just go ahead and publish a draft on your own"). Claims are
marked approved under that delegation; he reviews them in the admin draft.

- [x] Opening: the reader's problem. How do you run a model job while you sleep without it spending what you need awake? Thesis.
- [x] The story: a nightly summary job, ~22,000 calls in three days, weekly limit full; I found it Sunday.
- [x] Why each call cost so much: the harness came with every call (105k context, thinking). Lean flags → 48.6k, ~9× cheaper per call.
- [x] Nothing in the job could say "enough": quotas stop a run only when the account is empty; a watchdog restarted it.
- [x] The account was a default, not a choice.
- [x] The same family in my notes: the 430-tool call, the OCR budget, the 48-agent fan-out, the 182 subagents, the restart loop at 227.
- [x] What I changed, step by step, with the commands (diagram: before/after flow of one call and the cap).
- [x] How I checked it: measured two real inputs, gates, tests, a cross-harness review.
- [x] What did not work: thinking cannot be switched off; `--bare` needs an API key; the cap count has slack.
- [x] Checklist for any unattended job (written for the page, labelled as such).
- [x] Closing: back to the Sunday morning.
