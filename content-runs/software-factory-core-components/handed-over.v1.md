Most people who want a software factory start at the top. They read about levels of autonomy, picture agents handing work to other agents, and begin wiring the fancy parts together before the basics hold. The question I keep coming back to is which parts the line cannot run without, and what your options are for each. The core of a software factory is the small set of components its line cannot run without: intake, spec, planning, the implementation loop, verification, code review, merge gates, deploy, monitoring and the learning loop. Once each of them is defined properly, you have the infrastructure for a good software factory; if they are not ready, there is no point in talking about a software factory at all.

This post goes through those ten components. [The first post](/developer/blog/software-factory-foundations/) listed the parts with one question each. Here I stay with the core ones and, for each, lay out the options you have and then say what I recommend. Where the Sochnei Habinah podcast reached the same conclusion, I say so. The recommendations come from my research notes, and where I have built something myself I say that, and where I have not I call it a plan.

## The core line

Ten components are easier to hold in your head as five stations. Work enters, gets shaped into something buildable, gets built, gets checked, ships, and then the lesson flows back to the start.

```text
 PLAN    intake > spec > plan
 BUILD   implementation loop
 VERIFY  tests and QA > code review
 SHIP    merge gate > deploy > watch
 LEARN   retro changes the line
    |
    +--> back to intake and spec
```

Each station hands the next one something durable, a ticket, a plan, a diff, a review, a release. The last station feeds the first, which is what makes it a line and not a list.

## Plan: intake, spec and planning

Intake is the single door through which all work enters the factory. The options run from typing prompts into a terminal with no tickets at all, which is fastest for one person and leaves no memory between sessions, to one ticket system that an intake agent fills from every channel, to triggers where a label on an issue starts a background agent, to signal-driven intake where alerts and user feedback become candidate work. The ticket-backed options keep requests from getting lost but need prompts that make tickets good. The trigger and signal options skip human judgment unless you add it back, and they flood you with low-value work if triage is weak.

What I recommend is one backlog, filled by an agent that drafts tickets for your yes. Keep each ticket to the problem, the idea and the direction, and leave the how to planning. A small skill can do that shaping from a single sentence, and refuse to put implementation in the ticket.

Add issue-to-PR triggers only for small repos that run unattended, and add signal-driven intake once monitoring is in place, because it is noisy without it. The podcast agreed on a single door and on classifying task size early so small work does not pay for a big process.

The spec turns a ticket into something an agent can build and a checker can verify, with what is in scope and what done looks like. The options are to write it inside the planning chat, which is fast and leaves nothing durable to verify against, or to keep spec documents that you maintain, which are reviewable but rot when nobody updates them. A third option is gap analysis, where the agent researches the repos, compares the ask with the current state and asks you questions that each come with three ranked answers. A fourth commits the spec and its explicit checks as a pull request, so every later check has a fixed target. The last keeps holdout scenarios outside the repo, so the builder can never read what it is graded on. They are costly to write, and they are the only evidence the builder cannot game.

What I recommend is the committed validation contract, with the three-ranked-answers format for the questions you are asked. A plan with checks written into it is already a validation contract. I would trial holdout scenarios on two or three of your most important products before spreading them. The podcast leaned the same way, toward spec-driven work with end-to-end checks, and it was open about the disagreement with test-driven development.

Planning produces the technical plan, and the decision surface is where you read it and decide. Plan mode in the harness is the simple option, though long plans bury their decisions in prose. A planning artifact with a decisions section shows several options per decision and lets you decide quickly across parallel sessions, but someone has to build and maintain the template. You can also have devil's-advocate agents attack the plan before you see it, which costs tokens and can loop forever without a cap. A short plan keyed to your architecture documents is fast to read and makes scope creep visible, if those documents exist.

What I recommend is a decisions-first artifact, plus one critique pass before it reaches you. A good pattern is two review agents that read the plan with no conversation context: one checks the plan against the code, and the other looks for what is missing. I would add a reviewer from a different model family. Cap the rounds at two or three, which is also where the podcast landed, and let the critics be your own, built around your domain, not a generic pack.

## Build: the implementation loop

The implementation loop is the inner cycle of writing code, running checks, fixing and repeating. One long session that plans, codes and reviews is simple, and in practice the agent grades its own work too kindly. Separate invocations with fresh context for implementer and validator give independent judgment and less context rot, as long as each hand-off artifact is complete. Capped retries with escalation bound the cost: a cheap model tries, a stronger one tries after it, then the loop stops and asks a human. Set the cap too low and it gives up early. A separate choice is when architecture gets applied, either up front by keeping changes close to the current design, or at review, where the first goal is only to make it work. Agents copy bad patterns they find in legacy code, so the second choice has a price.

What I recommend is fresh context per stage and capped retries with escalation, using cheaper models for the implementation itself, which is what the podcast said too. Decide the architecture timing out loud. For a greenfield project of your own, put the architecture constraints up front. For legacy code, apply them at review, next to a short document of the current and the desired architecture. In my setup a check must fail before the work starts, so a passing check cannot pretend to prove something.

## Verify: testing and review

Verification produces evidence that a change does what the spec says, from outside the loop that wrote it. It decides how many agents you can safely run. Agent-written unit tests are cheap, but tests written from the code reproduce its bugs and agents edit tests until they go green. Mechanical checks outside any model, such as lint, types and a check that test files were not altered, cannot be talked around and catch only what they encode. Agents driving a live preview through a QA checklist catch the change that passes CI and is still wrong, and they need a bootable preview and test data. You can put independent verifiers behind one abstract verify call so the agent cannot pick and choose. You can also use holdout scenarios, or have a fresh session read the pull request and write tests meant to break it.

What I recommend is the investment that pays back most in the whole core. Start with one verify entry point per repo, add anti-tamper checks on test files, then agent end-to-end QA with screenshots as proof, then challenger tests for risky changes, and a holdout trial on one flagship product. I run QA walkers per user journey and count a pass only when there is proof attached.

Code review judges correctness, design, security and maintainability, and once agents write fast, review is the jam. Reading every diff yourself gives full understanding and does not scale. Several narrow reviewers, one per lens, are focused and grounded in your standards, and their noise adds up. One precision-tuned reviewer with a funnel that prunes, verifies and caps comments has high precision and is a single point of failure. A reviewer from another model family avoids self-preference. Agents reviewing each other can loop, and they need strong verification underneath. A team review book mined from past pull request comments encodes your real standards, and keeping it in sync is the hard part.

What I recommend is cross-family review in every case, where a model from one family reviews what another wrote, and a living review book mined from real comments. Whether several lenses beat one tuned reviewer I have not settled. I would run both for a few weeks, measure noise, and pick with a rule written before the data arrives. The podcast favoured multi-aspect reviewers and risk-based human review, which fits the next station.

## Ship: merge gates, deploy and monitoring

Merge gates decide whether a change merges and who approves it. A human approving everything brings the bottleneck back, and no gate at all is how bad changes ship. A risk router written in code sets a floor, so migrations, auth, permissions, infrastructure and secrets always get a human, and it can only raise attention, never lower it. A plan-conformance check confirms the change equals the approved plan and nothing more. Splitting epics into small pull requests at planning makes each one easy to judge. You can accept by trying the feature yourself, or auto-merge classes of low-risk change once they have a clean record, which needs a rule to revoke the privilege.

What I recommend is the risk router as a small script, the conformance check in the review step, your own hands-on acceptance for anything a user sees, and auto-merge only for classes that have graduated. This matches the podcast: a few human gates, small pull requests, human review by risk.

Deploy gets merged code to users safely, and it is the least mature station in every source I read. Merge equals deploy works when the platform checks health and rolls back on failure. Feature flags and progressive rollout shrink the blast radius, at the price of running a flag system. A human-gated release tied to the reviewed commit gives control and costs speed.

What I recommend is merge equals deploy with automatic rollback for personal projects, and a human gate for anything where a bad release has standing consequences.

Post-deploy monitoring watches production after a change and turns problems back into tickets. The cheapest option is a session-scoped loop, where the session that merged the change keeps checking logs and health for an agreed window and then closes. A monitoring agent can correlate pushes with performance, which catches slow regressions such as a missing index, and it needs metrics tooling. The fullest option sends incidents to tickets that enter intake by themselves, which closes the loop and drowns you without triage.

What I recommend is starting with a session-scoped watch: for a fixed window after a merge, probe the live system regularly, reading and reporting only. Add the correlation agent and incident-to-ticket later.

## Learn: the learning loop

The learning loop turns every correction into a permanent improvement to the factory, not just to today's output. Most people skip it. You can edit your rules file when you notice a repeated mistake, which is simple and depends on your memory. A retro agent can run on pull request approval and ask what you corrected, which assumption was wrong and what context would have prevented it. You can treat every human intervention as a factory bug, with a reviewed fix and a regression check. Or a background process can read sessions and propose edits to your knowledge base for approval.

What I recommend is the retro on approval, reading the run journal and proposing diffs to your rules, skills and checks, applied only on your yes. Changes to the factory itself should never be autonomous. The podcast said the same, and kept a journal per ticket so the retro has something to read.

## How to tell your core is ready

Go through the list as questions. Does every task enter through one door? Does every task carry checks that exist before the work? Has a plan been attacked before you see it? Does implementation stop at a cap and ask? Does something outside the builder produce evidence? Does a reviewer from another family read the diff? Does code, not mood, decide who approves? Can a bad release roll back, and does someone watch it? Does a correction change the line?

If most answers are yes, you have the infrastructure for a software factory, and adding autonomy is a decision. If several are no, fix those first. The next post covers the additional components, the ones that help once the core stands, and the ones people use that I think you can skip.
