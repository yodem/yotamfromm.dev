I built [an artifact](https://claude.ai/artifact/GN3z49jKU6J7R4aBRE3JqV) that covers every component of a software factory, and I am adding a standards layer to it: for each component, what a good output of it looks like. That layer is the point of this post. A software factory is not the pipeline you build; it is the standards you set for every component in it: what a good story, a good plan, a good bug and a good code review is.

## The standards come from the team

The components are generic. Every team has a story, a plan, a review and a bug, and the artifact can lay them out for anyone. The standards are not generic. What counts as a bug, how deep a plan goes and what a reviewer must check are very personal to each team, and no artifact can decide them for you.

Two teams can share every component and still need different standards. For a team that ships an API to outside customers, a renamed field in a response may be a bug. For a team on an internal tool, the same change may be routine. One team wants a plan to list every route it touches; another, with a small codebase and a short review loop, is fine with the areas. Neither is wrong. Each standard encodes what that team has learned to care about.

So the artifact gives a starting shape, and the team fills it in. A study of context files points the same way: it found that "context files are useful for specifying non-standard coding practices" ([Gloaguen et al., Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988)), the rules that are yours and not everyone's.

This came out of my work meetings on the factory. The research behind the artifact splits the factory into 25 components; the artifact is the place to see them all. Here are three standards, in enough detail to argue with.

## How deep a plan goes

A plan says what a change will do before anyone writes the code. The first question is depth.

On the frontend, does the plan describe the actual components and their structure, or only mark the areas in the code that will change? On the backend, does it name the route with its required and optional parameters, or only say "change this route"?

OpenAI's guide to execution plans gives a direction: "Err on the side of over-explaining user-visible effects and under-specifying incidental implementation details." ([OpenAI cookbook, Codex ExecPlans](https://developers.openai.com/cookbook/articles/codex_exec_plans)). From that, my research proposed a middle depth. It is a proposal built on the sources, not a measured finding.

Too shallow is a plan that says only "Update the orders route to support filtering." The agent then guesses the parameters, the errors and whether existing callers break.

The middle names the route, its required and optional parameters, the response and the errors, and leaves the body of the code out.

Too deep is a plan that pastes the code itself. It goes stale the day the code changes, and the agent copies its mistakes along with it. Where your team draws that line is exactly the kind of decision the standard records.

## The main example: what is a bug

My main example is the definition of a bug. What counts as a bug, and what is expected behaviour that someone did not like? Without a written answer, every agent answers differently.

Open source projects treat "bug" as a claim to check. In Traefik's triage guide, "Maintainers will validate if the problem is a bug by trying to reproduce it." ([Traefik contributors guide](https://github.com/traefik/contributors-guide/blob/master/issue_triage.md)). For agents, a July study found that "both models depend on localization cues and expected behavior" ([Khatib et al., What Makes a Good Bug Report for an AI Agent?](https://arxiv.org/abs/2607.07593)).

The block below was written for this page from those sources. It has not been run anywhere; it is a starting point for your team to change:

```text
A report is a bug when all three are present and a reproduction shows the gap:
  expected   what should have happened, in the user's terms
  actual     what happened instead, with the error or the screen
  where      the route, file or screen, as far as the reporter knows
Missing "expected": send it back as a question, not a bug.
Does not reproduce: label it possible-bug, ask for steps, do not start a fix.
Reproduces but matches the spec: it is a feature request.
```

## A standard that already exists: the docs layout

Some standards are already written. The clearest one I run is the docs layout inside a repository, from OpenAI's [Harness engineering](https://openai.com/index/harness-engineering/) by Ryan Lopopolo: "So instead of treating AGENTS.md as the encyclopedia, we treat it as the table of contents." The knowledge itself sits elsewhere: "The repository’s knowledge base lives in a structured docs/ directory treated as the system of record."

In my own repos the agent's instruction file points to the docs in three lines and does not copy them:

```text
- Read docs/README.md first.
- Read docs/product.md and docs/architecture.md before any plan.
- Add an ADR when a decision changes the architecture.
```

A small script in CI fails when a core doc is missing. More on this in [What goes in the repo, and what goes in the LLM wiki](/developer/blog/repo-docs-vs-llm-wiki/).

## Who reads a standard

Every standard has two readers. The agent needs to know what to do: the routes, the parameters, the fields of a bug. The person who runs the factory needs to see, in plain words, what changed and how it will be checked, because that person notices when the line drifts.

## Sahar Carmel: team leads own the standards

Sahar Carmel, co-founder and CTO of Trove (the library where I keep this research, so read this with that in mind), made the same point on the Hebrew podcast Osim Tochna, in [an episode on why companies fail at adopting agents](https://youtu.be/XYH5LHjkPtE). What follows is my paraphrase from rough auto-captions, not a quote.

Ask an average team lead what the standards of their code review are, he says, and they have no answer. Agents expose that gap more than anything, because the standards lived in people, and agents have neither the reviewer nor the person who set the rules. His answer is that the standards belong to knowledge owners, and that the team lead has to manage them. That is the team-owned half of my argument, from someone who reached it through code review.

## Start small, and add a standard each iteration

You do not need to decide every standard before you start. That would be the line-first mistake again, with documents instead of agents.

Start with something. Run the factory on small things first: a small bug, a short plan, one route. Keep a few standards in mind, the bug and the plan depth above, without writing all of them down on day one.

Small tasks are cheap to check. A person can read the whole output, compare it with what they would have done, and say exactly where it went wrong. On a large task the gaps pile up, and you cannot tell which missing standard caused which mistake.

Then let each run teach you. When the agent's output and a person's answer differ, that gap tells you which standard is missing or wrong. Write that one standard down, or change one line of it, and run again. Each iteration adds a standard, and the factory gets better one component at a time.

The order matters less than the habit. A team might write the bug definition first because bugs arrive every day, then the plan depth once the first plans come back too vague or too long. When a component runs for a few weeks with no gap, its standard is probably good enough for now, and the next task can be a little bigger. This is the plan I am following, not a loop I run end to end yet:

```text
small task -> agent's output vs a person's answer
  same   -> keep going, try a bigger task
  differ -> write or change one standard, run again
```

Small tasks first, one standard per gap. Over time the team's standards fill the layer that the artifact only sketches.

Product and UX get their own post. If you already have a written standard for one component of your own flow, a bug, a story or a review, I would like to see it: [get in touch](/contact/).
