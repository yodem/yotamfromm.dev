Agents build fast now. Give one a task and you get a pull request, often a good one. That speed has a side effect people notice late: the line builds exactly what you feed it, and it builds the wrong thing just as fast as the right one. The first part of a software factory is the work that enters it: whether tasks are defined properly, and whether they come from channels that reflect the real situation and the real need from the field. If this part is not sound, every station after it works on the wrong input.

This is the second post in my series on the software factory. In [the first one](/developer/blog/software-factory-foundations/) I listed ten parts that every development flow needs before anyone joins them into a line. This post takes the first two: how a task is defined, and where it comes from. Along the way it touches the step right after them, deciding which task to build next.

As in the first post, for each part I give what my research found, what I actually run, and where my own setup falls short.

## What a ready task says

A task can fail in two opposite ways. It can say too little: "fix the login" leaves the agent to guess what is broken and for whom. Or it can say too much: a ticket that already names the files to change and the functions to add has made the planning decisions before anyone planned. The agent then builds the first idea that came to mind, not the best one.

The research I read lands between the two. A task should carry the problem, the idea and a direction, and leave the how to the planning stage, where the full context of the code is available. It adds one more condition that I now think is the most useful line in a ticket: a task is not ready until it says how the result will be checked. If it does not say, the agent should ask before planning starts, because every later station will need a target to judge against.

That condition is what separates a task from a wish. "Make search faster" is a wish. "Search on the tags page returns in under a second on the production data, checked by the existing smoke test" is a task an agent can plan and a checker can verify.

## How my /ticket skill shapes a task

Work in my personal projects starts with one command and one sentence:

```prompt
/ticket <idea>
```

The skill turns the sentence into a Linear issue with a title that states the outcome and three short sections: Problem, Idea and Direction. It is strict about what stays out. The skill's own rules say not to invent implementation: no code, no file diffs, no commands, no step lists. Facts that are not in the sentence or the repository stay out too.

Before it files anything, it does two more things. A script picks the right project from a list of my projects, based on the repository I am in, and asks me when it cannot decide. Then it searches that project for an existing issue with similar words, and if it finds a likely duplicate, it shows it to me and asks instead of filing a second one.

What works: my tickets have one shape, they never smuggle a plan into the description, and the same task does not land in two places. What does not: the ticket says nothing about how the result will be checked. That line appears later, when `/drive` writes the plan and every step gets a check command. Where it is registered, a hook runs those checks when a step is marked done and refuses the completion if one fails. So the contract exists, but it is born in planning, not in the ticket. By the research's own standard, my tickets are not ready when they are filed.

## The channels question

The second question is harder, and it is where my setup is weakest. Do tasks come from channels that reflect the real situation, the real need from the field?

The research gives a clear principle first: one door. All work, whatever channel it came from, should end up in a single backlog. If requests live in chats, emails and someone's memory, the factory cannot prioritise them, and agents start work without a stable reason for it.

Behind that one door, it names four ways to feed the backlog. The simplest is no tickets at all: work starts as a prompt in a terminal, which is fast for one person and forgets everything between sessions. The second is a ticket system filled by an intake agent, which turns messages from every channel into well-shaped tickets. The third is a trigger: a comment on an issue or a message in a chat starts an agent that opens a pull request. The fourth is signal-driven intake, where alerts, errors and user feedback enter on their own and a triage step decides what becomes work.

Joe Paravisini's factory shows the second and fourth together. In his signal stage, ideas, bugs and alerts all become issues in Linear, and an agent reads his voice transcriptions and creates tickets for him ([Paravisini, Building a Software Factory](https://joeparavisini.com/writing/building-a-software-factory/)). But nothing moves until he applies a label: in his words, models are not ready to decide their own work, and he has cancelled or heavily changed several tickets at that checkpoint. Augment's factory connects Slack for product feedback and PagerDuty for incidents to the same backlog ([Augment](https://www.augmentcode.com/blog/beyond-ai-coding-agents-how-we-built-augments-software-factory)).

Mine has one channel. The `/ticket` skill's own note says it is the only intake until another channel exists, and today none does. Every task in my system starts with me typing a sentence. That keeps quality high, since nothing enters that I did not think about. But it means the backlog reflects what I remembered to type, not what happened. A bug a reader hit, an error in a log, a question someone asked me in a message: none of these reach the line unless I carry them there by hand.

## Triage: deciding what to build

Once tasks are in, someone has to decide which one is next. This matters more as the rest of the line gets faster. My research and Augment's write-up describe the same pattern: as coding speeds up, the bottleneck moves to review, then to verification, and finally to deciding what to build. A factory that can build anything in an afternoon is limited by how well it chooses.

The research describes the options as a ladder. At the bottom, a person grooms the backlog by hand when there is time, and statuses drift away from what is really happening in the code. Above that, a scheduled agent reads the open tickets and pull requests, fixes statuses that no longer match, and proposes what to do next. For teams there is a third option: a named person decides, within a fixed window, and the time decisions take is measured.

My own state is the bottom rung. My research notes put it plainly: a weekly audit and a weekly review page, with no continuous loop. On the weekly page I answer each proposal with apply, trial or reject, and a skill turns my answers into changes. That works for changes to how I work. It does nothing for the backlog itself, where statuses drift between weeks.

## Questions that are fast to answer

One more idea from the research belongs at the door, because it decides how much of my time intake costs. When a task is unclear, the agent has to ask. The research's best version of this is gap analysis: the agent first reads the repositories, compares the request with what exists, and only then asks, with each question offering three ranked answers and room for free text. Answering takes seconds instead of a paragraph.

My `/drive` skill does part of this, one stage later. Its planning rules say facts come from the repository and my knowledge store, never from me, so I am only asked what only I can decide. It asks in rounds, and every open decision comes with a recommended answer worded so that "yes" accepts it. What it does not do is run at intake: the questions come when I start a goal, not when the ticket is filed, so a ticket can sit in the backlog for a week with a gap nobody asked about.

## Today, and the line the research points to

```text
TODAY
  my sentence
      |
  /ticket: problem, idea,
  direction, project,
  duplicate check
      |
  Linear backlog
      |
  weekly review by hand
      |
  /drive: questions, plan,
  check per step

NEXT
  messages, errors,
  feedback, my sentence
      |
  intake agent drafts
  a /ticket issue
      |
  my yes (a label)
      |
  ticket says how it
  will be checked
      |
  daily triage proposes,
  I decide
      |
  /drive
```

The first diagram is what runs today: one channel, a shaped ticket, a weekly review by hand, and the check defined only at planning. The second is the line my research points to: several channels through one agent, my approval as the gate, the check defined at the door, and a daily triage that proposes while I decide.

## What I will try next, and what you can check today

The second diagram is a plan, not something I run, so I hold it to the rule from the first post: a part earns its place only when it proves it gives more than it takes. Three changes come first, in this order. The `/ticket` shape gains a fourth section that says how the result will be checked, so a ticket is ready when it is filed. An intake agent drafts tickets in that shape from messages and errors, and files nothing without my yes. And a daily triage pass reconciles the backlog with the state of the code and proposes a short list, while the choice stays mine.

If you want to check your own door before building anything, four questions cover it. Does every task say how its result will be checked? Is there one backlog, or do requests live in several places? How many of last month's tasks came from something a user or a system reported, and how many from your own memory? And when the line can build anything quickly, who decides what it builds next, and how long does that decision take?

The next post in this series moves one station down the line: planning, and how to let several critics attack a plan before anyone builds it.
