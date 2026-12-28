Software factories are everywhere in what I read and hear right now. There are levels of autonomy to climb, dark factories where nobody reads the code, and diagrams of agents handing work to other agents. The pull is to start from the top: wire up the line, add more agents, and hope the output gets better. A software factory is, in the end, the components every development workflow needs anyway, brought together into something more orderly that runs more autonomously. Once each of those components is set up properly, you have the infrastructure for a good software factory; if they are not ready, there is no point in talking about a software factory at all.

This post opens a short series. I have been researching how people build these factories: talks, podcasts, engineering blogs from companies that run them, and the setups of people who run one alone. Before I write about orchestration and autonomy, I want to start where the research kept sending me: the parts.

## What people mean by a software factory

The idea is older than the agents. Joe Paravisini, who runs a factory alone across several products, quotes Dex Horthy tracing the idea of a software factory back more than half a century ([Paravisini, Building a Software Factory](https://joeparavisini.com/writing/building-a-software-factory/)). What changed is who works at each station.

My research notes describe it as a production line rather than a tool. There is a fixed sequence of stations: intake, plan, build, verify, review, merge, deploy, monitor, learn. Each one hands the next a durable artifact, and humans stand at a few chosen gates. The line exists because writing code got cheap while the whole organisation did not speed up with it.

The useful idea underneath is that the bottleneck moves. Automate the writing and review becomes the slow part. Automate review and verification becomes the slow part. Automate that, and what is left is deciding what to build. Augment, writing about the factory it built, says the same thing in its own words: as coding speeds up, the bottleneck moves to review, verification, planning, incident response and feedback, and they added agents wherever work piled up rather than in lifecycle order ([Augment](https://www.augmentcode.com/blog/beyond-ai-coding-agents-how-we-built-augments-software-factory)).

Dan Shapiro's five levels give the vocabulary. At level three you are a manager whose life is diffs, and "almost everyone tops out here". At level five the process is "a black box that turns specs into software" ([Shapiro, The Five Levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/)). Reading that, I asked the question this post is about: what has to be true about each station before you take the human out of it?

## Ten parts, one question each

Here is the list I work from. It is not a framework; it is the set of things a good development flow does anyway, whether a person or an agent does them. My fuller research map has twenty components, with foundations such as the context layer, the execution environment, security and the numbers you track; those come later in the series. These ten are the ones you already do, well or badly, before any factory exists.

```text
 1  Define the task
 2  Take it from the right channel
 3  Plan it, then attack the plan
 4  Build it by method
 5  Review it against two standards
 6  Test it, and QA it on a preview
 7  Deploy it, with rollback and a
    clear "done" signal
 8  Check the release and the rest
    of the system
 9  Handle what breaks
10  Learn from the run
        |
        +--> back to 1 and 3
```

The ten parts in order, with the feedback loop running from the last part back into how tasks are defined and planned. In words: each part hands its result to the next, and the last part changes the first ones.

For each part I give the question to ask, what the research says, and what a good answer looks like. I am not describing my own setup here: I am still deciding how my own factory should look, and I will come back to that at the end of the series.

## Where the work comes from

The first question is whether the task is defined properly. A task that already says how to build something has made the decisions that belong to planning; a task that says too little leaves the agent to guess. The research I read lands between the two: a ticket carries the problem, the idea and a direction, and leaves the how to the planning stage, where the full context of the code is available. It adds one more condition that I now think is the most useful line in a ticket: a task is not ready until it says how the result will be checked.

The second question is harder: do the tasks come from channels that reflect the real need from the field? The principle is one door. All work, whatever channel it came from, should end up in a single backlog, or the factory cannot prioritise it and agents start without a stable reason for the work. Behind that door, the strongest setups feed the backlog from more than one person's memory. In Paravisini's line, ideas, bugs and alerts all become issues, an agent turns his voice notes into tickets, and nothing moves until he applies a label. A backlog fed only by what one person remembers to type will build what that person remembers, not what users hit.

## Planning that gets attacked

The third question is whether planning is done with quality, with several critics from different angles reading the plan before anyone builds it. The pattern that keeps coming back is an adversarial review: reviewers who did not write the plan, each looking from one aspect (correctness against the code, security, what is missing), and who see only the plan and the repository, not the conversation that produced it.

The research adds two cautions. The critics should be your own, built around what matters in your domain, not a generic pack. And the loop needs a cap, because agents left alone will critique a plan for dozens of rounds and burn tokens doing it. I wrote about the approaches in detail in my post on [planning in Claude Code](/developer/blog/planning-in-claude-code/).

## Building by method, not by one prompt

The fourth question is whether your development tools make the work precise rather than arbitrary. One prompt, accept the result, done: that is the thing to avoid.

Three ideas recur. The depth of the process should follow the kind of work, so a one-line change does not pay for the ceremony a new system needs. The session that leads the work should plan, brief and verify, and leave the building to other agents with fresh context. And the research names a pyramid of constraints: make wrong code impossible through structure first, then through types, lints and CI, and only last through instructions in prose. Rules that cannot have exceptions belong in hooks and permissions, not in a prompt the model may skim.

## Review against two standards

The fifth question is whether review checks the code against the standards of your project and the standards of the world. Those are two different things, and one reviewer prompt rarely holds both.

The research supports a split. Reviewers from a different model family catch what the same family misses. Narrow lenses, such as security, data and interface, do better than one generic pass. World standards can come from reference books the reviewer reads as grounding, and project standards can grow from the review findings themselves, turned into rules a human accepts. The research also records an open argument: some practitioners tune one precise reviewer instead of many lenses, and the honest answer is to measure both.

## Tests, and QA on a preview

The sixth question is whether testing proves the code works: unit tests, integration tests, and a QA agent that checks the behaviour on a preview environment, not only in production.

The research is blunt about unit tests written by agents. An agent that writes tests from its own code reproduces its own mistakes, and an agent under pressure will edit a test until it turns green. So those tests are scaffolding, and the evidence that counts comes from running the system. Spotify ranks its failures the same way: the worst one is a pull request that passes CI but is functionally incorrect, because it erodes trust ([Spotify Engineering](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3)). The setups I trust most generate a QA checklist from the diff, walk it in a real browser against a preview of the change, and refuse to count a pass that comes without proof such as a screenshot.

## Shipping, watching, and what to do when it breaks

The seventh, eighth and ninth questions are where the research itself is thinnest. My notes call deployment the least mature station in every source.

Deployment needs two things: a way back, and a clear signal that the deploy has finished. Paravisini's line does both in one move: merge deploys, and a check after the deploy rolls back automatically on failure. After the release, the eighth question asks for an agent that checks the feature you shipped and the rest of the system right away, not only whether the site answers. And the ninth asks what happens when something does break: the research has little beyond an incident that turns into a ticket, and the idea of an andon cord, where one incident takes away a class of change's right to merge unattended.

## The loop that improves the line

The tenth question is the one I think matters most: after every feature or deployment, do you stop and rethink how to make the process better?

I am not alone in ranking it first. Paravisini calls his learning stage, where every correction gets routed somewhere permanent, the one that "turned out to be the most important stage". The talks and podcasts I studied call it the part most people skip. My research notes put the principle in one sentence: every human intervention is a bug report on the factory. If you had to fix something by hand, the fix is not only to this output; it is a change to a context file, a skill or a check, so the next run does not need you there.

## Before you connect the parts

That is the argument of this post. If you connected all ten parts today and let the line run on its own, the weak parts would not disappear. They would run faster, without anyone there to catch what they miss. Faros, measuring teams that sped up their code generation, found median review time up five times and incidents per pull request up three times ([Faros, The Acceleration Whiplash](https://www.faros.ai/research/ai-acceleration-whiplash)). That is what speeding up the line looks like when the stations behind the code are not ready.

So before building a factory, take the ten questions and answer them about your own flow. Where a part works, keep it and make its output something the next part can read. Where it does not, fix that part first, by itself, with a person still at the gate. When every answer is good, you will find that you already have most of a factory, and what remains is connecting the parts.

The next posts go one level deeper: first the core components a factory cannot run without, with the options for each and what I recommend, then the components to add later and the ones I would skip. At the end of the series I will share the artifact I built from this research, the tool I use to customise a factory for my personal projects and for my work.
