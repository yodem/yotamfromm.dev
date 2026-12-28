# Sources: unattended-ai-jobs

Mode: developer. `gather.mjs` not run: the topic is not in `content/topics.yaml`, so these are curated by hand from
Trove. Private books (Way of Work, Projects & Journals, Archives) are Yotam's own first-hand evidence: describe and
cite them to him, quote only what he approves in `/content evidence`. No Sefaria internals: the trigger case is
described as "a nightly summarisation job on my dev server".

## The trigger case (first-hand, this week)

1. **The nightly summary job that filled a weekly limit (2026-11-26 to 11-28).**
   - Ref: Yotam's own run ledger and Claude Code session logs on the dev server; fix measured 2026-11-29.
   - About 22,000 headless `claude -p` calls on Haiku in three days, around the clock, on the personal seat. Each call
     loaded the full harness (~105k context), ~13k thinking tokens to write ~600 tokens of output. Lean flags:
     48.6k context, cost per call down ~9×. Daily cap now in code. A watchdog restarted the job after a kill.
   - Why: the post's spine.

## Earlier cases of the same family (Trove, Personal · Way of Work & AI Practice, `cmv2pma4n0kqi0jl9opqfqys7`)

2. **2026-11-05: `claude -p --tools ""` loaded every MCP tool.** p. 36. 430 tools, ~397k tokens, $1.59 before the
   first action; `--strict-mcp-config` → $0.05. A per-call `--max-budget-usd` cap is what exposed it. Why: the same
   harness-weight cause, three weeks earlier, caught by a cap.
3. **2026-11-15: paid OCR run drained an API budget.** p. 34. ~700 calls, ~30% avoidable, restart from zero, thinking
   tokens not counted. Rule: estimate and ask before any run over ~50 calls. Why: no estimate before a paid run.
4. **2026-10-25: a fully parallel fan-out hit the monthly spend limit; 48 agents failed.** p. 157 (WRK-94, WRK-95).
   Why: parallelism without a cap.
5. **Week 2026-11-13 to 11-19: one session sent 19.9M tokens to 182 subagents; 5-hour limit cut builds mid-step.**
   p. 32. Why: unattended work must checkpoint, because the quota is a failure mode.
6. **2026-11-13: a headless lead idled two hours; 2026-11-09: background subagents killed at 10 min.** pp. 157, 271.
   Why: unattended runs fail silently, not loudly.
7. **2026-11-23 to 11-26: wrong seat, seat limits.** p. 31. A fan-out ran on the wrong seat; the personal brief
   stopped at the weekly limit. Why: which account pays is a decision, not a default.
8. **2026-11-26: four bugs only the first live unattended run found.** p. 31. Why: tests stub the external commands.
9. **2026-11-09: a health check said "healthy" at systemd restart 227.** p. 36. Why: restart loops hide; count restarts.

## Rules from his books

10. **Caps, gates and routing live in code, not the prompt.** WoW p. 44 (WRK-14), p. 161.
11. **Every loop ends in a named outcome under a cap.** WoW p. 44 (WRK-13: "fails slowly and bills the whole time").
12. **Hard caps reserved at admission; soft accounting overruns.** Personal · Engineering Practice pp. 51, 91, 93;
    WoW p. 183 (62 agents burned a 5-hour Opus allocation in 18 minutes).
13. **Retries owned by one layer, with a budget; classify failures.** Engineering Practice p. 51 (466 of 513
    retries wasted); Distributed Task Reliability p. 5.
14. **Cost estimate before a paid run; pin the model per subagent.** WoW pp. 183, 250, 252.
15. **A static pre-launch check is a floor, not a cap.** WoW p. 161 (13 bypasses found).
16. **Lean headless flags.** Claude Code docs mirror in Trove, pp. 38-39 (`--max-budget-usd`, `--max-turns`,
    `--strict-mcp-config`, `--setting-sources`, `--tools`, `--effort`).

Not in the books (do not attribute to them): watchdogs that restart a job, and which seat runs nightly jobs. These
come only from case 1.

## SEO / AEO notes

Answer in the first 40-60 words; question-style H2s; one H1; first-hand numbers; citation next to each claim;
paragraphs of 3 sentences or fewer.
