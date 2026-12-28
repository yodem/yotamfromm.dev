Software factories are everywhere in what I read and hear right now. There are levels of autonomy to climb, dark factories where nobody reads the code, and diagrams of agents handing work to other agents. Software factory is a buzzword. In the end it means one thing: all the components of a development flow running continuously, in sync, from the task to the lesson learned after release. That is why the work starts with each component on its own; once each one is set up properly, you have the infrastructure for a good software factory, and if they are not ready, there is no point in talking about a software factory at all.

This post opens a short series. I have been researching how people build these factories: talks, podcasts, engineering blogs from companies that run them, research papers, and the setups of people who run one alone. My notes now hold more than a hundred sources. Two of them shaped this post more than the rest, because they describe a whole flow, station by station: a talk by Sahar, the CTO of Trove, about the factory he runs in a two-person startup, and an episode of the Hebrew podcast Sochnei HaBina (AI Agents), where Oren Shir and Nir Ben David describe how they build these flows with engineering organisations. I will use both as a guide through the components.

## Even the people who build them call it hype

The first thing both sources do is lower the volume. Sahar opens his talk by saying the term is a bit hype, and that he does not think there is a clear definition of what a software factory is. Handing everyone Claude Code or Codex, he says, does not make an organisation faster, and most companies that claim otherwise are not there, or are there only at the margins. The podcast hosts say the same in their own words: there is a lot of noise out there, a lot of unclear concepts thrown into the air.

When they do define it, the definitions point at the same thing. For Sahar, a software factory is a system that lets you deliver at a high pace, where the only bottleneck left is deciding what to develop. For the podcast, it is the goal, an accelerated development process for the whole company, and the means is an agent-driven development life cycle with a few human checkpoints. Mid-episode they settle on a more modest name for the engine itself: a coding factory, a machine that receives intakes on one side and puts out pull requests on the other.

The reason it matters is the same in both. Individual developers get large speedups from coding agents, yet whole organisations do not come close to the same gain, because the slow part moved. When writing code is cheap, the bottleneck becomes the requirements, the context, the review, the testing and the deployment. A factory is the attempt to speed up all of those together, and that is exactly why it falls apart when one of them is weak.

## The flow, station by station

The idea is older than the agents. Joe Paravisini, who runs a factory alone across several products, quotes Dex Horthy tracing the idea of a software factory back more than half a century ([Paravisini, Building a Software Factory](https://joeparavisini.com/writing/building-a-software-factory/)). What changed is who works at each station. Here is the flow both sources walk through, in the order the work moves:

```text
 1  Intake: where the task
    comes from, how it is shaped
 2  Planning: the plan, and the
    critics who attack it
 3  Build: implementation by
    method, not one prompt
 4  Review: project standards
    and world standards
 5  Testing and QA on a preview
 6  Merge and deploy
 7  Monitoring after release
 8  Retro: learn from the run
        |
        +--> back to 1 and 2
 Context runs under all of it
```

The stations in order, with the learning loop running back into intake and planning, and the context layer underneath every station. Each station hands its result to the next, and the last one changes the first.

For every station there are several options, and the two sources often choose differently. In this post I give each station what it is, what Sahar does, and what the podcast recommends. The next posts in the series open each station properly, with all the options I found and the one I would pick.

## Intake and planning

Intake is how a task enters the line. Sahar keeps one backlog in Linear, filled automatically from messages that arrive anywhere, chat, email or a conversation in the corridor, with an agent shaping each request into a ticket. His tickets carry only the problem, the idea and a direction, never the implementation. The podcast starts from a PRD, an epic or a ticket, and adds a step I find very useful: the agent compares the request with what already exists in the repositories, asks the clarifying questions with three ranked answers and room for free text, and does not move on until it is agreed how the result will be checked.

Planning is where the two sources diverge first. Sahar plans in a personal artifact, a page with a decisions tab where each open decision shows the situation, why it matters, a recommendation, what you gain and what it costs to skip it, next to a design canvas with comments wired back to the agent. He asks for several options every time. The podcast puts an adversarial step before any human sees the plan: advocate agents, each looking from one aspect such as security, correctness or efficiency, attack the plan, score it, and wake the human only on a good score, with the rounds capped at two or three. Their plans are short: a list of the architectural changes, tied to the architecture documents, with a diagram or a small page to look at.

## Build and review

The build is where most people start, and both sources treat it as the least interesting station. Sahar plans each lane with a strong model and lets cheaper models build the lanes in parallel, API, web, email and docs, with one agent integrating them at the end. His rule for this stage is make it work first. The podcast splits the work by repository, one agent per repository under an orchestrator that checks what comes back, and asks the implementation to stay as tight and close to the current architecture as possible. They also keep the workflow itself out of the skills: the steps and retries live in a separate flow file, and a task-size classifier decides how heavy a run should be.

Review is where Sahar brings architecture in. Several specialised reviewers read the change in parallel, one each for code, interface, security and data, grounded in best-practice books, and a fixer closes what they find; he does not read the diffs himself, and suggests teams build a review book from their own past pull-request comments. The podcast also uses multi-aspect reviewers in a loop with the implementation, and adds a human checkpoint with three tools: classify the change by risk, so internal changes pass and anything touching the database, tokens or endpoints gets a human look; check that the change matches the approved plan and nothing more; and split large features so each pull request stays small enough to read.

## Testing, deploy and monitoring

Sahar calls QA the biggest enabler of the whole factory. Every pull request gets its own preview environment, the pull request carries a QA checklist written for agents, and small agents drive a browser through the user flows and post screenshots as proof. Unit tests, when he needs them, come from a separate challenger session whose job is to break the change.

The podcast agrees on evidence attached to the pull request, and the hosts disagree with each other on the rest: one wants strict end-to-end validation before any pull request opens, and the other warns that real enterprise environments are messy and should not block adoption. One proposes writing tests first so the agent gets it right the first time; the other answers that agent-written unit tests tend to be bloated and written to pass the agent's own gate.

Deploy and monitoring are the thinnest stations in both, and in most of my research. In Sahar's flow, human acceptance is by experience: he tries the feature, and only then tells the agent to merge; the merge deploys, and the same session watches production for an agreed time before it closes. The podcast describes the human approval as the third checkpoint, and monitoring agents that watch production after a push and connect a spike in database load to the change that caused it. They admit this part is still immature.

## The loop that improves the line

The station both sources care most about is the last one, and it is the one I think matters most. The podcast calls it the part most companies miss: when a human approves a pull request, a retrospective agent asks what the human corrected, which assumptions were wrong and which gap in the context caused them, and opens pull requests against the documentation and the rules, for the owning team to approve. Sahar's version runs in the background: it reads past sessions, notices recurring topics and proposes edits to the knowledge the agents read, with him as the gatekeeper. The principle is the same: every human intervention is a bug report on the factory.

## Context under every station

Underneath all the stations sits the context the agents read, and here the two sources disagree most sharply. Sahar keeps knowledge in a managed library outside the repository, read on demand, and warns against filling the context with markdown files; as the CTO of the company that sells that library, his claim that it works better is his own, and unverified. The podcast puts a fixed set of files in every repository, product, architecture, implementation and contribution guides with drill-down documents underneath, plus one central context repository that maps how the repositories relate. I wrote about this choice in more depth in [What goes in the repo, and what goes in the LLM wiki](/developer/blog/repo-docs-vs-llm-wiki/).

## Why each component comes first

Put the two sources side by side and the buzzword dissolves into a list of components, each with real choices: one backlog or many channels, a decisions page or advocate agents, architecture up front or at review, end-to-end tests or agent QA, a library or files in the repo. None of these choices is about the factory as a whole. Each is about one station, and each station can be weak on its own.

That is the argument of this post. If you connected all the stations today and let the line run on its own, the weak ones would not disappear. They would run faster, without anyone there to catch what they miss. Faros, measuring teams that sped up their code generation, found median review time up five times and incidents per pull request up three times ([Faros, The Acceleration Whiplash](https://www.faros.ai/research/ai-acceleration-whiplash)). That is what speeding up the line looks like when the stations behind the code are not ready.

So before building a factory, look at each station in your own flow and ask whether it would hold if everything around it got faster. The next posts take the stations one by one: first the core components a factory cannot run without, with the options for each and what I recommend, then the components to add later and the ones I would skip. At the end of the series I will share the artifact I built from this research, the tool I use to customise a factory for my personal projects and for my work.
