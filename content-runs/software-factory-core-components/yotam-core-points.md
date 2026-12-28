# The core in my words (2026-12-03)

Yotam's dictated list of the components that matter most; dictated 2026-12-03

- Where the different agents run.
- What daily work should look like, in general.
- The whole flow, from the sources that open a ticket to an agent that looks at them and classifies them.
- By that classification, decide whether a task goes straight to production or through stages before it, and which people must step in so it is done right.
- How knowledge is kept for the organization: what lives in each repo, and what lives in an LLM wiki as the company's second brain.
- How a plan is written: its structure, which agents and agent roles critique it, and which models do that.
- When plan critique ends and the plan-writing session has addressed every rejection, decide whether a human steps in, then move to execution.
- How we execute: if by workflow, its structure; which agent implements, which reviews; which review parameters matter for each kind of task (for example, a design task weights design over other things); after review, how we know the code was really done right.
- Tests, from unit to integration, and how we make sure there are not too many useless tests (agents write tests freely).
- CI; after CI passes, deploy to a preview environment and run end-to-end tests there with Playwright or an alternative.
- Finally, how to deploy, how to roll back, and how to verify the deploy, for example a QA agent goes over the site and checks the basic and important functions; then call it a success.
- Among the most important: how the whole process is documented for every task, so that daily, weekly or monthly every component of the process can be improved.
- Measure beforehand what matters to us (a baseline), to judge progress, efficiency and the place of the software factory in the company.

Each team has to work these out for itself; not every component is critical, so skip or adapt what you want.

## On the builder

The generic builder artifact collects all the information I gathered, with a basic analysis, so anyone can enter their own system and get suggestions. People should duplicate it, fill it in, and hand the output to Claude to build their factory.
