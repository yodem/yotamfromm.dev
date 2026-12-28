Once the core of a software factory works, the next question is what else to build, and what other people build that you can leave alone. Beyond the core components of a software factory there are additional components worth adding once the core works, and there are components that people do use but that I think are not really necessary. For each one I lay out the different approaches and the options you have, and then say what I recommend, which is close to what the Sochnei Habinah podcast said.

[The first post](/developer/blog/software-factory-foundations/) in this series listed the ten parts every development flow already has. This post is about everything around them. Some of it earns its place once the core is steady. Some of it is popular and, for a small or solo factory, can wait or be skipped. I split the post that way, and I say where the research behind it comes from, because the recommendations are only as good as that research. None of what follows is a claim about what I run today.

## The shape: core, additions, and what to skip

I picture three rings. In the middle is the core, the ten parts from the first post. Around it sit the additional components, each one a real need that shows up only when the core is carrying real work. Outside sit the things I would not build yet, or at all.

```text
 SKIP OR POSTPONE
 giant context file, skill packs,
 peer swarms, level five too early
 ----------------------------------
   ADD LATER
   triage, context layer, flow,
   environment, routing, records,
   security, metrics, roles, evals
   --------------------------
     CORE
     the ten parts from
     the first post
```

The ring each item sits in is a judgment about timing. An addition is something you meet when a problem appears, such as a backlog that drifts or a bill you cannot explain. A skipped item is something the research says costs more than it returns at small scale, and I name the condition under which that changes.

## Choosing the work and feeding it context

**Triage and prioritisation** keeps the backlog honest so the next batch of work is the right one. Once building is cheap, deciding what to build becomes the slowest step. You can groom by hand, which is free but drifts away from what git and pull requests say. You can run a scheduled agent that reads open tickets and pull requests, fixes statuses and fills the next cycle, at the cost of tokens on every run and a decision about whether it may change priorities. You can set up a decision-latency system with a named decider and a comment window where silence counts as consent, which suits teams but is more process than one person needs. Or you can try the idea first in a prototype mode, where an idea runs end to end with every question auto-answered and you decide from something you can touch.

What I recommend is the scheduled loop that proposes and never decides, plus the prototype lane for ideas you cannot judge from a description. A prototype is a way to learn what you want and is never merged.

**The context and knowledge layer** is everything the agent needs that is not in the code, such as conventions, architecture and the knowledge that lives in people's heads. When agents are slow or wrong, a thin environment is often the cause rather than a weak model. The options run from one big context file, which is simple and rots quickly, to a short map file that points into structured docs, to a vendor-neutral folder of fixed files in every repo with a central repo that maps products to repositories. You can add a curated library of stable knowledge that is injected on demand, or a retrieval index or knowledge graph over the code for very large codebases.

I recommend the short map file plus structured docs, with a job that keeps the docs fresh, and every rule pushed as far down as it will go, into lints, hooks and checks before prose. The podcast made the same call for many repos, a vendor-neutral folder with fixed entry files and drill-down, kept current by hooks and a retro agent.

## Running the work

**Workflow orchestration** is the program that moves a task through the stations, deciding what runs next and when to stop. If that flow lives in prompts, agents loop or skip steps. The options are a skill that lets a strong model improvise the flow, clean skills with a declarative flow file, a state machine in code that puts agents in contained boxes, a graph of phases with edges judged by a model, and long-lived role agents that coordinate as a team.

I recommend the code or flow-file approach, with a task-size classifier at the start that picks how deep the process goes, and with caps on retries kept in the flow and never in skill prose. The podcast landed on clean skills plus a YAML flow file, which is the same idea.

**The execution environment** is where agents run and what they can touch. An agent cannot verify what it cannot build and run. You can run on your laptop, which is simple and stops when the lid closes. You can use an always-on server with a terminal multiplexer, which is cheap and limited to one machine. You can use disposable cloud sandboxes with warm snapshots, which scale and make full permissions safe, at a setup cost. You can use the background agents that vendors run, which need no infrastructure and give you less control. And you can give every pull request or worktree its own running copy of the system so agents can do real end-to-end checks.

I recommend starting local or on one always-on machine, adding a per-worktree running environment so a QA agent can drive the app, and looking at sandboxes only when you need more than a handful of concurrent runs. The podcast said to start local and move to the cloud once the factory works.

**Agent topology and model routing** covers how many agents work on a task and which model does which job. This is where cost and correlated failure live. On topology, one strong agent working sequentially is the most reliable and the simplest to debug. A planner with parallel lanes, an integrator and specialist reviewers is faster when work splits cleanly. Peer swarms with no central orchestrator look impressive and tend to lose. On routing, you can use one model everywhere, tiered models where strong ones plan and review and cheap ones build, or a different model family for each role.

I recommend central orchestration, fan-out only when the work decomposes cleanly, and tiered models as the default policy. I would also cap the work that needs your own judgment at about two or three concurrent tasks, because that is your attention limit, not the compute limit. The podcast also favoured cheap models for implementation and fan-out capped at two or three iterations.

## Seeing, protecting and steering the factory

**Run records and observability** are durable notes of what each run did and why. They let you debug the factory itself and trace a bug back to the assumption that caused it. You can rely on transcripts, which cost nothing and are hard to search. You can keep a folder per ticket with the spec chain and a timestamped journal, build traces before adding autonomy, treat the commit chain of plans and specs as the audit trail, or capture every session with a dedicated tool.

I recommend a folder per ticket with a light journal that records stage, model, duration, verdict and every human intervention, because it feeds both the retro and the metrics. The podcast kept a per-ticket journal in the same spirit.

**Security and governance** limits what agents can do and what they can leak. Unattended runs cannot rely on permission prompts. The options are prompts, which only work interactively, a sandbox with no real credentials so that full permissions are safe, hard controls such as hooks, deny rules and branch protection, a full security lifecycle with threat models and audit logs, and self-hosted vendor agents when credentials matter.

I recommend the sandbox for unattended work and hard controls for any rule that cannot have exceptions, since prose is the weakest layer. Accountability stays with the person who merges, so the gates exist to let that person own the result.

**Metrics and economics** tell you whether the factory beats working alone and what it costs. People misjudge their own speed. One study of experienced developers ([METR](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)) found they believed they were faster while measuring slower, and a later follow-up is described as weak evidence, so treat the point as a warning about gut feeling rather than a verdict. The options are gut feel, flow metrics such as lead time and pull requests per week, three north-star numbers derived from the journal, git and the ticket tool, token cost per feature, and review precision with decision latency.

I recommend the three numbers, minutes per merged pull request, the revert rate after two weeks and dollars per merged pull request, on one board, with a baseline taken before anything else changes. The podcast pointed the same way, toward throughput and cost per feature rather than the speed of a single task.

**Human roles and interface** decide where you sit in the line and how the factory reaches you. You can babysit the agent in an editor, which the podcast rejected outright. You can work through async interrupts, where agents run in the background and ask for a decision by chat. You can keep three fixed gates at intake, plan and pull request, or you can keep a human only at the knowledge gate once verification is strong enough to trust.

I recommend the three fixed gates now, with code review delegated except where the change touches something risky, and a move toward fewer gates only as verification matures. Try the feature yourself before merging. The problems you find are usually a decision the agent made silently.

## Keeping up with new models

**Model upgrades and factory evals** exist because every new model can change how your prompts and skills behave, sometimes silently. You can swap and hope, which is free until a quiet change breaks runs. You can re-tune prompts to the vendor's guide on each release and run a sanity check, which is cheap and not a regression suite. Or you can keep a golden-case suite with fixed cases per skill, code graders first, a judge calibrated on your labels and a locked scorer.

I recommend the re-tune and sanity check for minor skills and a golden-case suite for the few skills you depend on daily. Watching how often skills and tools are actually used also catches silent regressions.

## What people use that I would skip or postpone

This section is my current judgment, and I built the list from verdicts in my research rather than from taste. I have not tested each of these myself, and I would change my mind on any of them when its condition is met. For each I give what it is, why people use it, and when it becomes worth it.

**Generic skill packs.** These are popular bundles of ready-made planning and workflow skills. People use them because they are free and fast to adopt. The podcast called the popular ones very bloated, and both talks in my research called them generic and unmeasured. Writing lean skills for your own domain keeps control of how you plan. A pack becomes worth a look when it is measured against your own tasks and beats what you wrote.

**One giant context file.** People put everything in one root file because it is the simplest start. OpenAI's own account of building with agents found that a single huge instruction file crowds the window and rots ([OpenAI](https://openai.com/index/harness-engineering/)). It is fine in a tiny repo. Once there are more than a few modules, a short map plus docs wins.

**Peer swarms.** Many agents coordinating without a central orchestrator look like the future. A study summarised in my notes found multi-agent setups lost on average and that uncoordinated agents amplified errors several times over compared with a centralised setup ([write-up](https://janmejai2002.github.io/blog/stanford-cs329z-when-multi-agent-systems-hurt/)). They may suit research setups. For production, central orchestration is safer.

**Unbounded loops, and caps written in prose.** Agents critiquing and fixing each other feels thorough, and a cap written into a skill feels like enough. Left alone, loops burn tokens for dozens of rounds. Cap them at two or three iterations and enforce the cap in code or a flow file. There is no condition under which I would drop the cap.

**Lights-out autonomy at the top level.** The dream is a dark factory where nobody reads the code. People chase it because the idea is exciting, and Dan Shapiro's levels name it as the top ([Shapiro](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/)). StrongDM runs without human review and has invested heavily in a proving system of scenarios the builder never sees ([StrongDM](https://factory.strongdm.ai/principles)). Without holdout scenarios, I would not aim at level five. With them, and per class of change, it becomes reasonable.

**Agent-written unit tests as proof.** A green suite feels like evidence. But tests written from the code reproduce its bugs, and agents write tests to pass their own gate. Spotify ranks a pull request that passes checks but is wrong as the worst failure ([Spotify Engineering](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3)). I use unit tests as scaffolding and make end-to-end and scenario evidence the gate. The podcast hosts disagreed on this, one wanting test-first design, so I count it as disputed.

**One giant pull request.** It saves the effort of splitting the work. It also hands the reviewer the part of the line that is already the slowest, and Faros found review time rising sharply on teams that sped up code generation ([Faros](https://www.faros.ai/research/ai-acceleration-whiplash)). Plan small pull requests at planning time. A big one is acceptable only for a mechanical change that a script verified.

**Your own agent infrastructure.** Building the machinery that runs agents feels like control. The podcast advice, and mine, is to build the factory on your machines first and move it to a cloud instance running a familiar harness once it works, not to write the infrastructure yourself. It becomes worth it when you have many concurrent runs and a full stack to boot.

**Vendor lifecycle platforms with no way out.** A vendor platform promises the whole line at once. My research says much of today's scaffolding may be obsolete within months as models improve, so do not over-build, and adopt a vendor platform only if you can back out of it. A factory also needs management support, since it is a process and not one team's side project.

**Heavier machinery for larger scale.** A knowledge graph over the code, a graph pipeline with model-judged edges, long-lived role agents, a full security lifecycle and full session capture all have a real place. They are infrastructure to run and keep current, and the research says they fit very large codebases, long branching pipelines or compliance duties. Until you have one of those, they are weight.

I would not put the retro loop on this list, even though it looks optional. Both talks called it the part most people skip.

## The order to add things in

The research gives an order by bottleneck, and the additional components fit into it. First, measure, because a run journal and the three numbers give every later change a baseline. Second, build verification, with a single verify entry point, checks that cannot be edited to go green, and end-to-end proof on previews, because verification decides how many agents you can trust. Third, add a risk router, a check that the change matches the plan, and graduated auto-merge, so that review effort follows risk instead of landing on every pull request. Fourth, settle the reviewer arrangement with data, lenses against one tuned reviewer. Fifth, add the retro loop so corrections become context, rules and checks. Last, add intake and triage agents, once the line is trustworthy, because only then does what to build become the real bottleneck.

Most of the items in the second ring come in at the start of that order, records and metrics first, and the rest arrive when their problem does. Everything in the outer ring waits until its condition is true. If you disagree with any item I would skip, tell me which one and what condition you would add, because that is the part of this list I most expect to change. At the end of this series I will share the artifact I built from this research, the tool I use to customise a factory for my personal projects and for my work.
