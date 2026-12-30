---
mode: developer
type: post
title: "A typed judge in shadow: what I measured and why I promoted nothing"
summary: "I tested Jev, a model that answers closed questions with a typed answer and a probability, in shadow at real decision points in my workflow. It was a good gate against needless skill loads, but it did no better than the planner's own labels on outcomes and picked skills worse than the model that reads the skill list, so nothing was promoted and the bake-off against Sonnet 5 still has no verdict."
category: ai-workflow
series: { slug: measured-trials, order: 2 }
tags: [experiments, typed-judge, jev, shadow-mode, model-judge]
lang: en
status: published
aiAssisted: true
publishedAt: "2026-10-02"
comments: false
sample: false
source: { kind: manual, ref: "Trove PJ cmv2pmm3d0kyb0jl95737rxlv p20; Trove WoW cmxso6aem2d6f0lmz36xdq8w7 p479", note: "PJ p20 (Jev adoption): Experiments table (2026-09-20 skill routing, n=65: harness 75% vs router 43%, needless loads blocked 10/14 vs 0/14; a needless load costs ~2.7k tokens), 2026-09-24 '100 cases' (2,192 calls, 0 adjudicated live votes, promote nothing), 2026-09-24 outcome test (535 fresh calls, same answer 96-100%, reordered options 0.873-0.975, risk AUC 0.61 vs 0.63, effort rho 0.44 vs 0.32, role 75% vs 73%), 2026-09-27/28 bake-off vs Sonnet 5 armed (ten wiring defects, 216 fake rows, HTTP 402 outage: 104 of 194 rows), learn-gate and evidence-question fixes (120 calls, 6/94 uncertain). WoW p479 (decision-layer cascade; map, shadow, measure, promote; at least 100 adjudicated cases)." }
image: {"src": "/media/jev-typed-judge-trial/cover.webp", "alt": "A water pipe that splits around a new brass tap fitted beside the old one: the old tap still carries the flow, and a small counter tag hangs on the new one", "prompt": "Make one illustration for an article on a personal website.\n\nTHE PIECE\nTitle (for your understanding only; do not write it in the image): שופט מוקלד במקום קריאה למודל: מה מדדתי ולמה לא קידמתי דבר\nCentral idea: Jev, a model that answers closed questions with a typed distribution, was shadowed at real decision points; against outcomes it matched the planner and did not beat it, so nothing was promoted.\nShow this one concrete image from the text: a water pipe that splits around a new brass valve fitted in parallel to the old valve: the old valve still carries the flow, the new one sits beside it with a small tally tag hanging from it\nWhy this image (the sentence or idea it illustrates): shadow mode: the new judge answers but its answer is not used, and the old answer stays connected as the fallback\n\nSTYLE GUIDE (shared by every image on the site)\n## Family\nOne visual family for the whole site: quiet, material, made by hand. Every image shows one concrete thing taken from\nthe piece's own text (an object, a place, a gesture of materials), never a generic \"technology\" or \"spirituality\"\npicture. The image carries a fact about its post; it is not decoration.\n\n## Medium\nFlat-lit still life in a printmaking register: risograph or linocut texture, visible paper grain, two or three ink\nlayers with slight misregistration. Matte, no gloss, no 3D render look, no photo-realism, no lens effects.\n\n## Composition\n- Landscape 16:9 (the site crops to 1600 x 900).\n- One subject, placed off centre, with generous empty paper around it; a calm, legible silhouette at small sizes.\n- The right-hand third stays quieter than the left (the page is right-to-left and the title sits near it).\n- Seen straight on or from slightly above. Simple shapes, few objects, no clutter.\n\n## Palette family\nWarm paper grounds and deep, committed inks. Each mode below takes its own variant of this family; the variants share\nthe paper, the grain and the binding thread gold `#B08A3E`, so the three modes read as one site.\n\n## Never appears\n- No faces, no people, no figures or silhouettes of people, no hands, no body parts.\n- No likeness of Yotam or of any real person.\n- No text of any kind: no letters, words, numbers, Hebrew or Latin script, logos, signatures, watermarks, captions,\n  readable code or readable screens. Pages, scrolls and screens show only abstract lines standing in for text.\n- No brand marks, no product names, no app icons.\n- No gradients used as glow, no neon, no lens flare, no glossy 3D.\n\nMODE COLOURS (developer)\nAccents: verified teal `#1E8A73`, prompt amber `#C98318`, and agent indigo `#4D4DC4` for lines that branch or connect, like a diff or a flow.\nNever near-black with a lone acid-green glow.\nColours (flat ink layers on the paper; they set colour only, never extra objects): #F5F6F2, #10161D, #1E8A73, #C98318, #4D4DC4.\n\nSUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or\nbinding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.\n\nHARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of\nanyone; landscape 16:9; one concrete subject on quiet paper.", "provider": "codex"}
---

The rule said I would promote nothing before 100 adjudicated cases. An adjudicated case is one where someone checked the judge's answer against what actually happened. A few days in I expected to be close, so I asked my agent to count overnight and decide by the rule.

The log held 2,192 calls. That looked like plenty, until the count split it.

Of those, 848 came from one offline evaluation of 152 tasks, which measured agreement with another model's labels, not correctness. Another 24 were live shadow votes: the judge answered next to the current mechanism and changed nothing. Both runs that produced them used prompts I made up to test the wiring. The other 1,320 calls, from pilots and everyday runs, had not been checked against an outcome either. Adjudicated cases: zero.

The decision waiting for me in the morning was "promote nothing". This page is how I got there, what the trial did show, and why the judge still runs in shadow.

## An if-statement that costs a model call

My workflow has decisions a script can't make, even though the answer is closed: yes or no, one of a few options, or a rating. Should a skill load before this task? How risky is this edit?

Before Jev, a brittle keyword check or a full model call answered them, the second in effect a very expensive `if`. A needless skill load adds about 2,700 tokens to the session.

Jev comes from TypeSafe, a vendor that sells small decision models through an API; it calls them System One models. Jev writes no text. It returns a typed answer plus a probability for each option, in three shapes: Noul for yes or no, Choice for one of N, and Score for a rating. Could it take over some closed decisions, and at what cost in accuracy?

## What I read before the first call

My learn workflow read the vendor docs, five TypeSafe repos, community threads and independent measurements, and wrote an 89-page reference book in Trove for my agents. Four findings mattered.

**Choice is position-sensitive.** The order of the options can change the answer.

**Calibration was not the best available.** Calibration error is the gap between stated probabilities and how often the model is right. One independent test put Jev at 0.105 against 0.081 for an open encoder model.

**Most of the latency is network.** A call took about 740 ms on a new connection and about 300 ms on a reused one; Jev's own service time was about 80 ms.

**Independent results varied.** In one test Jev matched the baseline on all 61 routing cases; in another it scored 65% against the baseline's 70%. None came from my workload, so I would run it in shadow first.

Community field reports gave me one more rule, which I'll call the evidence rule: ask the model for evidence, and compute the verdict in code. Ask "does the text say the task touches secrets?" and let code decide whether to stop, instead of asking "should this stop?".

## A rule written before any data

Before the first API call I wrote the adoption rule: map the decision points, write the tolerance for each, run Jev in shadow, adjudicate disagreements, then measure.

Promotion needed at least 100 adjudicated cases, accuracy within the tolerance, and confident answers on about 60% or more of cases, with the incumbent kept as a fallback. The first pilot's tolerance was 10 points, written under "Written BEFORE running".

One decision point I marked "do not use Jev" for good: the lane. That is whether a task is answered inline, run as a workflow, or sent to an executor pane, a separate terminal pane where another agent runs. A rule table makes that choice. Jev was asked the lane question in shadow, for measurement only.

## A small tool and the first tests

I built `jev-ask`, a thin command-line tool so any script or hook can ask one typed question: state on stdin, answer out as JSON. I typed the API key into the macOS Keychain myself, so the agent never handles the secret. Every call is logged, but only the state's length and a hash, because it can be anyone's text.

**The first test measured my scraper.** I asked Jev to re-judge 59 past verdicts on proposed practices, with labels my scraper had pulled from changelog prose. Jev agreed with them 37% of the time. Always answering "defer" would have scored 40.7%.

I checked the five biggest disagreements by hand. In all five the scraper had the label wrong, not Jev.

**The second test, skill routing, split in two.** A vendor-published two-pass design for ranking skills would not compile, with 57 Rust errors, so I reimplemented its idea. I'll call that the router: my code, with Jev inside. Against it stood the incumbent: Claude reading the skill list itself.

I replayed 65 past turns where a skill was used, and a referee decided which skill, if any, each needed. An offline replay, so the promotion rule did not count them.

The incumbent picked the right skill 75% of the time; the router, 43%.

The other side was needless loads. The referee found 14 turns where a skill was loaded that the turn did not need. The router would have avoided 10 of them; the incumbent avoided none. Claude chooses better, but only the router ever says "no skill".

My note: "use it as a gate, not a picker". Each skill decision cost about $0.0001, at a median 693 ms.

**A third probe, in Hebrew, looked good until set against a baseline.** On 177 proofreading edits, Jev agreed with another model's risk labels 77% of the time, but always answering "low" would have scored 84%.

## Shadow mode, and switches that were off

Next I wired Jev in shadow into four decision points: the skill hook, proofreading edits, a chapter-relevance check in my writing skill, and a gate for my learn workflow. Each exits 0 when Jev fails.

The first weekly report said "no usage" at four points; in fact their switches were off. Each point now reports live, armed (on but unused) or BROKEN.

Then I audited my callers against the evidence rule. It exists because verdict questions, such as "should this fire?", came back near-random even when the evidence questions under them were near-certain. The learn gate's call exited 2, a usage error, so Jev never answered at all. The gate now asks two factual yes/no questions, `new_subject` and `one_off`, and code computes the decision.

The first live lane questions came back uncertain both times. "Over an hour?" and "unattended?" are forecasts, and nothing in the text answers them. I rewrote them as literal checks, and my book gained the readable-state rule: an evidence question must be answerable by reading the state.

On the third run only 6 of 94 votes were uncertain; a known no came back at 0.01 and a known yes at 0.99.

## Testing against what happened

The 848 offline calls in the opening count compared Jev with the planner, a step in my orchestration plugin that labelled each task's risk, effort and role before an agent picked it up. Jev was the candidate to write those labels instead.

After the count I compared both to outcomes. That day I wrote a preregistration, the test and decision rule set down before any data, and ran 535 fresh calls, with no errors, over 178 tasks from 34 runs in 8 repos. The truth was what happened to each task: rejected or fixed, time from spawn to accept, and the files its branch changed.

- **Risk.** AUC measures how well a score ranks risky tasks above safe ones: 0.5 is a coin flip, 1.0 is perfect. Jev scored 0.61, the planner 0.63. The 95% interval of the difference ran from -0.16 to +0.13. Because it crosses zero, the test could not tell them apart.

- **Effort.** Rank correlation with real time was 0.44 for Jev and 0.32 for the planner, n=37, and the interval again crossed zero. Jev never answered "small".

- **Role.** 75% against 73%, on 44 tasks, too few to tell apart.

A private script, `score.py`, did the scoring from the task datasets and Jev's answers, with a paired bootstrap for each interval.

My reading at the time: "Nothing here argues for promotion; the case for Jev would have to be cost or availability, not accuracy."

On repeats with the same input and option order, Jev gave the same answer 96 to 100% of the time, and yes/no probabilities moved by at most 0.007. Reordering the options dropped agreement on risk to 87%.

## A bake-off against Sonnet 5

The planner had its own context, so a tie with it said little about Jev against a plain model. After that tie I decided that cost alone would not justify a second moving part. I preregistered a direct contest: Jev against Sonnet 5, both answering the same question at every decision point, in shadow.

The rule, again before any data: keep a decision point only if Jev's accuracy or AUC beats Sonnet 5 with the 95% interval of the difference above zero. A tie is not a keep, and cost is not a tie-breaker. As I wrote in the rule: "I dont care about latency and cost, only the value."

A wrapper, `jev-bakeoff`, returns Jev's answer unchanged while a detached child asks Sonnet 5 the same question and logs a paired row. The judge was Opus 5.5, blind, with the arm order randomised. I would label 40 rows first; if Opus agreed with my 40 less than 70% of the time, Opus could not be used for keep or retire.

Live wiring found ten defects the unit tests had missed; for one, Sonnet answered with skill names instead of the options until I ran it with `--disable-slash-commands`.

Then the TypeSafe account returned HTTP 402, payment required, until I stored a new key. By 2 October the log held 194 rows, 104 of them without a Jev answer. The sample step now draws only rows where both arms answered.

By day seven, a one-time job on the dev server had judged 269 rows blind with Opus and drawn my 40-row sample. No model fills in my labels.

## What the trial taught me

Write the tolerance down first. It paid off at the first test: Jev's 37% against my scraped labels went in the bin without an argument, and the five checks by hand showed the labels were the problem.

Ask about evidence, not verdicts. A yes/no question about what the text says came back stable and clear; a verdict or a forecast came back uncertain. My first pilot's hard stop already had the right shape. Jev answered whether "Applying the practice requires handling API keys, tokens or other secrets, editing ~/.claude/settings.json, spending money, or deleting data.", and code turned a yes into "defer". A Choice, by contrast, could shift when I reordered its options.

Where the labels come from matters more than the score. Labels from another model, or from my scraper, measure agreement with that labeller. Only outcomes and a referee measured whether Jev was right. And "no difference" means I could not tell the two apart, which is weaker than equal.

A public paper, "JEV-as-a-Judge: Accept When Confident, Escalate When Unsure", found that confidence thresholds do not transfer between workloads. Any threshold I use has to be fitted on my own adjudicated cases.

## Where it stands now

Nothing was promoted. On outcomes Jev matched the planner and beat it on no field. No decision in my setup is made by Jev today.

The bake-off has no result yet, because the score step refuses until I label the 40 rows. Whether to keep or retire Jev is still open.

It still runs in shadow. The usage log that held 2,192 calls on the day of the count now holds 15,487, and 384 of them came in the week since 20 October. The skill hook asks "Which skill fits this request, or none?" on every prompt, and since 20 October the bake-off has logged 289 more paired rows at that point.

The planner-based points ended when I retired the [orchestration plugin](/developer/projects/orchestration/); its page tells why.

My global conventions keep a standing rule: when code cannot decide but the answer is yes/no, one of N or a rating, the middle tier is `jev-ask`, "never the sole gate on an irreversible action".

## How you can try it

**Get the official skill.** TypeSafe publishes an agent skill as a Claude Code plugin. My reference book gives the install as two lines:

```bash
claude plugin marketplace add typesafe-ai/skills
claude plugin install typesafe@typesafe-ai
```

I invoke it like this, and update it with the line after:

```prompt
/typesafe:typesafe-ai
```

```bash
claude plugin marketplace update typesafe-ai && claude plugin update typesafe@typesafe-ai
```

**Store the key yourself.** Create a key at `console.typesafe.ai/keys`. On macOS this prompts for it and stores it in the Keychain; on Linux, set `TYPESAFE_API_KEY` from your own secret store.

```bash
security add-generic-password -a "$USER" -s typesafe-api-key -w
```

**Take the tool.** `jev-ask` lives in my private config repo, so here is the whole file except the docstring at the top. It parses the arguments, reads the key from the environment and then the Keychain, sends one POST, logs the call, and maps failures to exit codes: 0 ok, 2 usage error, 3 no key, 4 API or network error.

```python
import hashlib
import json
import os
import pathlib
import subprocess
import sys
import time
import urllib.error
import urllib.request

URL = "https://api.typesafe.ai/v1/systemone"
MODEL = os.environ.get("JEV_MODEL", "jev-1.13.0")  # API requires model since 2026-09-22 (HTTP 422 without it)
# Every call is logged so "when was it used, how, what did it answer" is answerable
# later (`jev-usage.py`). The state itself is NOT logged — only its length and a hash,
# since state can be anyone's text. Set JEV_CALLER to name the caller, JEV_TAG to
# mark what the answer was used for. JEV_NO_LOG=1 disables.
ANALYTICS = pathlib.Path(os.environ.get("CLAUDE_ANALYTICS_DIR", str(pathlib.Path.home() / ".claude/analytics")))
LOG = ANALYTICS / "jev-usage.jsonl"


def log_call(kind, instructions, options, answer, ms, status, resp=None):
    if os.environ.get("JEV_NO_LOG") == "1":
        return
    row = {
        "ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "caller": os.environ.get("JEV_CALLER", "cli"),
        "tag": os.environ.get("JEV_TAG"),
        "cwd": os.getcwd(),
        "session": os.environ.get("CLAUDE_SESSION_ID"),
        "kind": kind,
        "instructions": instructions[:200],
        "options": options,
        "state_chars": answer.pop("_state_chars", None) if isinstance(answer, dict) else None,
        "state_sha256_8": answer.pop("_state_hash", None) if isinstance(answer, dict) else None,
        "answer": answer,
        "status": status,
        "latency_ms": ms,
        "model": (resp or {}).get("model"),
        "input_tokens": ((resp or {}).get("usage") or {}).get("input_tokens"),
    }
    try:
        ANALYTICS.mkdir(parents=True, exist_ok=True)
        with LOG.open("a", encoding="utf-8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    except OSError:
        pass  # telemetry must never break the caller


def key():
    k = os.environ.get("TYPESAFE_API_KEY")
    if k:
        return k
    try:
        return subprocess.run(["security", "find-generic-password", "-s", "typesafe-api-key", "-w"],
                              capture_output=True, text=True, check=True).stdout.strip() or None
    except (OSError, subprocess.CalledProcessError):
        return None


def question(kind, instructions, options):
    if kind == "noul" and not options:
        return {"type": "noul", "instructions": instructions}
    if kind == "choice" and len(options) >= 2:
        return {"type": "choice", "instructions": instructions, "criteria": {o: None for o in options}}
    if kind == "score" and len(options) >= 2:
        return {"type": "score", "instructions": instructions, "criteria": options}
    return None


def main(argv):
    if len(argv) < 2 or argv[0] not in ("noul", "choice", "score"):
        print(__doc__.strip(), file=sys.stderr)
        return 2
    q = question(argv[0], argv[1], argv[2:])
    if q is None:
        print("jev-ask: noul takes no options; choice/score need at least 2", file=sys.stderr)
        return 2
    raw = sys.stdin.read() if not sys.stdin.isatty() else ""
    if not raw.strip():
        print("jev-ask: pipe the state on stdin", file=sys.stderr)
        return 2
    try:
        state = json.loads(raw)
    except ValueError:
        state = raw
    k = key()
    if not k:
        print("jev-ask: no key — set TYPESAFE_API_KEY or add Keychain item typesafe-api-key", file=sys.stderr)
        return 3
    meta = {"_state_chars": len(raw), "_state_hash": hashlib.sha256(raw.encode()).hexdigest()[:8]}
    request_body = {"state": state, "questions": {"q": q}}
    if MODEL is not None:
        request_body["model"] = MODEL
    body = json.dumps(request_body).encode()
    req = urllib.request.Request(URL, data=body, method="POST",
                                 headers={"Authorization": f"Bearer {k}", "Content-Type": "application/json"})
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            resp = json.load(r)
    except urllib.error.HTTPError as e:  # status only: the request carries the key
        log_call(argv[0], argv[1], argv[2:], dict(meta), round((time.perf_counter() - t0) * 1000), f"http_{e.code}")
        print(f"jev-ask: HTTP {e.code}", file=sys.stderr)
        return 4
    except (urllib.error.URLError, TimeoutError) as e:
        log_call(argv[0], argv[1], argv[2:], dict(meta), round((time.perf_counter() - t0) * 1000), "network_error")
        print(f"jev-ask: network error: {getattr(e, 'reason', e)}", file=sys.stderr)
        return 4
    ms = round((time.perf_counter() - t0) * 1000)
    out = dict(resp["answers"]["q"])
    out["model"] = resp.get("model")
    log_call(argv[0], argv[1], argv[2:], {**out, **meta}, ms, "ok", resp)
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
```

Save it as `jev-ask` on your PATH and make it executable; in callers, check for exit 2, the learn gate's silent failure. The examples from its docstring:

```bash
echo "Help, payouts failing for 3 days" | jev-ask noul "The message conveys urgency."
git diff | jev-ask choice "What kind of change is this?" feature fix refactor docs other
cat essay.md | jev-ask score "How well argued is this?" weak adequate strong
```

**Read the log.** Here is one real row, a shadow skill question, with the time, working directory, session id and model removed. Set `JEV_TAG` to record what an answer decided, and `JEV_CALLER` to name the caller.

```json
{"caller": "cli", "tag": null, "kind": "choice", "instructions": "Which skill fits this request, or none?", "options": ["ocr", "academic-ingest", "keep-current", "none"], "state_chars": 311, "state_sha256_8": "1239a0b8", "answer": {"type": "choice", "choice": "ocr", "confidence": 0.09, "probabilities": {"ocr": 0.32, "academic-ingest": 0.3, "keep-current": 0.29, "none": 0.09}}, "status": "ok", "latency_ms": 238, "input_tokens": 380}
```

A bake-off row adds the point, the full state and both answers, under `jev` and `sonnet`.

**Attach the shadow to a hook.** The skill shadow is a `UserPromptSubmit` hook in Claude Code's `settings.json`. Here is its entry, with the other hooks on that event removed and my home path written as `~`:

```json
"UserPromptSubmit": [
  {
    "hooks": [
      {
        "type": "command",
        "command": "~/dev/claude-obsidian/hooks/bin/skill-router-shadow.sh"
      }
    ]
  }
]
```

The script finds `skill-router` and `jev-bakeoff` on the PATH, or takes them from `SKILL_ROUTER_CMD` and `JEV_BAKEOFF_CMD`, as `ROUTER` and `JEV_BAKEOFF_BIN`. A short Python step reads the hook's JSON payload, skips system notices and short prompts, and prints `rank`, the encoded prompt and the session id. The rest splits that line and runs the shadow detached, so a prompt is never delayed or blocked:

```bash
DECISION="${PARSED%% *}"
REST="${PARSED#* }"
PROMPT_B64="${REST%% *}"
SESSION_ID="${REST##* }"

if [ "$DECISION" != "rank" ]; then
  echo "skill-router-shadow: $DECISION" >&2
  exit 0
fi
[ -x "$ROUTER" ] || exit 0

# Runs the router, then — if it returned a shortlist — a shadow jev-bakeoff
# call for the "skill" turning point, with the original prompt as its state.
# Never touches this hook's own stdout/exit code.
run_shadow() {
  RANK_OUT="$(printf '%s' "$PROMPT_B64" | base64 --decode \
    | JEV_CALLER=prompt-hook CLAUDE_SESSION_ID="$SESSION_ID" "$ROUTER" rank --json 2>/dev/null)"

  [ -x "$JEV_BAKEOFF_BIN" ] || return 0

  SHORTLIST="$(printf '%s' "$RANK_OUT" | python3 -c '
import json, sys
try:
    d = json.loads(sys.stdin.read())
except Exception:
    raise SystemExit(0)
for name in d.get("shortlist") or []:
    print(name)
' 2>/dev/null)"
  [ -n "$SHORTLIST" ] || return 0

  OPTS=()
  while IFS= read -r opt; do
    [ -n "$opt" ] && OPTS+=("$opt")
  done <<EOF
$SHORTLIST
EOF
  [ "${#OPTS[@]}" -gt 0 ] || return 0

  JEV_CTX="$(python3 -c 'import json,sys;print(json.dumps({"session_id": sys.argv[1] if sys.argv[1] != "-" else None}))' "$SESSION_ID")"

  printf '%s' "$PROMPT_B64" | base64 --decode \
    | JEV_POINT=skill JEV_CONTEXT="$JEV_CTX" "$JEV_BAKEOFF_BIN" choice \
        "Which skill fits this request, or none?" "${OPTS[@]}" none >/dev/null 2>&1
}

if [ "${SKILL_ROUTER_SHADOW_DRY:-0}" = "1" ]; then
  run_shadow
  exit 0
fi

( run_shadow & ) >/dev/null 2>&1
exit 0
```

Two parts are private: the router that returns the shortlist, and `jev-bakeoff`. The wrapper takes the same arguments as `jev-ask`, so pointing `JEV_BAKEOFF_CMD` at `jev-ask` gives you the shadow call without the Sonnet pairing. Without a router, `OPTS` can be a fixed list of your skill names.

**Hand the method to your agent.** My runbook asks for at least 100 labelled rows with 30% held out: the threshold is fitted on the rest and then checked on rows it never saw. Here are the steps from that runbook, written out for this page; I did not run them as a prompt. Pick one closed decision in your own setup and ask your agent to work through them before any call:

1. Write down what the decision is today and who makes it: a script, a model call, or you.
2. Write the tolerance: how much accuracy you accept losing against today's answer.
3. Ask you whether the inputs hold personal data or other people's messages. If yes, stop.
4. Rewrite the question so the answer can be read from the state itself: no forecasts, no counting, one factor per question, and an escape option for a choice.
5. Plan the shadow run: the judge answers next to today's mechanism, changes nothing, and every row records a hash of the input, the answer, its probability and what actually happened.
6. Say what "adjudicated" means here and how you will reach 100 adjudicated cases, with 30% held out.
7. Stop and show you the plan before anything runs.

Before you promote a judge, count the cases you checked against what actually happened, and leave the calls in the log out of it. When I did that count, it came to zero. Forty rows are waiting for my labels. Until I label them, the bake-off has no verdict and Jev stays in shadow.
