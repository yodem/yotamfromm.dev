I typed `/learn` on a research question, and the first thing it told me was "Exa unavailable".

That made no sense. The Exa key was set in my shell. The plugin was installed. Its config file was there, with the right shape, naming both search servers. Nothing in Claude Code had printed a single error.

The cause took one command to find. The plugin's `.mcp.json` gave each server `"type": "url"`, a type that does not exist. The plugin loader drops such a server at load and says nothing. Every session had been running without it.

It was the second time a config that looked complete had loaded less than it named. The first time, on the dev server, all 10 of my MCP servers sat in a file Claude Code never reads for MCP.

This page lists the plugins and MCP servers I run in my personal setup, why each is there, what I dropped, how to install them, and the checks that would have caught both failures.

## Why the list got short

I asked for an audit of everything my personal Claude Code loaded. The inventory had 59 items: 36 plugins, 9 MCP servers and 9 claude.ai connectors, the integrations such as Gmail that come from my claude.ai account.

The audit gave each item an estimated token cost. The always-on load came to about 24k tokens per session; with the scoping it suggested, about 3k. Both are estimates, not counts from a meter.

The official docs changed my picture of cost. MCP tool schemas are deferred by default, so at startup only tool names and server instructions take context. The bigger cost is often a plugin's SessionStart hook, text it injects at the top of every session. The audit named superpowers and Trove as two that do this.

Three limits from the same docs decided the shape:

- Project settings are read only from the folder a session starts in, never from parent folders. So a folder scope means one `.claude/settings.local.json` in each project under that folder, and a new project needs the file again.
- `enabledPlugins: true` in project settings beats `false` in user settings, the settings in `~/.claude` that apply to every session.
- claude.ai connectors can be switched off per project or globally, but never switched on per folder.

## How I trimmed it

I chose a home for each item: manual (installed but off), one folder, or every session.

I made the change with a script. A multi-line heredoc pasted after `!`, which runs a shell line from inside Claude Code, had broken when the terminal indented and wrapped the lines. The note I left myself: ship the commands as a script file and run `! bash <path>` instead.

The script uninstalled 14 plugins and kept their data. The `--keep-data` flag keeps the plugin's folder under `~/.claude/plugins/data/`, logins included, so a plugin I bring back does not ask me to log in again. My academic-writer README gives the form:

```bash
claude plugin uninstall academic-writer@yodem --keep-data
```

Exa and the NotebookLM server moved to user scope, because I use them everywhere. The Gmail, Calendar, Drive and Claude Docs connectors went off by default; when a session needs one, I turn it on there with `/mcp`.

My own video-studio plugin became folder-only. It is off in my user settings and on in three video folders, `~/dev/videos`, `~/dev/video-projects` and `~/dev/hebrew-shorts`. This is the whole of `~/dev/videos/.claude/settings.local.json`:

```json
{
  "enabledPlugins": {
    "video-studio@video-studio": true
  }
}
```

academic-writer got the same treatment under `~/dev/jewish-studies`, with one file in the folder and one in each project inside it. Reading my settings for this page, I found it is also on in my user settings, so today it loads everywhere and the folder files do nothing. Trove stays global on purpose.

Two things surprised me on the way. The first: a plugin synced from my claude.ai account loads as `<name>@synced` and survives uninstall. To turn it off, add an entry under `enabledPlugins` in settings whose key is `<name>@synced`, with `<name>` the plugin's name, and set it to `false`.

The second: listing a connector's tools in `permissions.deny`, as `"mcp__claude_ai_<Name>"` with `<Name>` the connector's name, removes them from the session at once, while `/mcp` still lists the connector as connected. My personal settings hold no such entry, so I have no excerpt of my own to show.

## Checking what a session really loads

Installer success lines prove nothing, and neither does reading the config back. The real check is one call to `claude -p`, Claude Code run once with no interactive session. It prints a stream of JSON events:

```bash
claude -p ok --output-format stream-json --verbose
```

Read the first event, the one with type `init`. Its `plugins` and `mcp_servers` fields, and its tool list, show what the session actually loaded. I run it once inside a scoped folder and once outside. After the trim I checked four sample folders, and each showed the set I expected.

For a plugin's own MCP servers, the check that found the `/learn` bug is `claude plugin validate`. `<plugin dir>` is the folder that holds the plugin:

```bash
claude plugin validate <plugin dir>
```

On the broken version it reported `mcpServers.exa.type: unknown server type "url"`, and that the loader "silently drops this server at load". The lesson I wrote down: when a tool says a backend is missing but its key is set, run validate before restarting anything.

## Registering an MCP server so it loads

On the dev server, all 10 servers sat under `mcpServers` in `~/.claude/settings.json`, which Claude Code reads for hooks and permissions, not MCP. The knowledge-graph server had never stored anything.

The fix is to register servers through the CLI, which writes to a file Claude Code does read. This pattern from my notes is for a server that runs as a local command. `<name>` is what you call the server and `<command>` is the command that starts it:

```bash
claude mcp add -s user <name> -- <command> [args...]
claude mcp list
```

`-s user` registers it at user scope, for every project. The check is that every server you believe in shows Connected. MCP servers load when a session starts, so a server added mid-session is missing until the next session or a fresh `claude -p` child.

A server reached over the web takes a URL and a transport instead of a command. This is the line my design skill gives for Stitch, where `<key>` is a key made for Stitch:

```bash
claude mcp add --transport http --scope user stitch https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: <key>"
```

A general `GOOGLE_API_KEY` lists Stitch's tools, but every call fails with "API keys are not supported". Only a key made for Stitch works.

For exa and notebooklm-mcp I did not keep the lines I typed. The registry in `~/.claude.json` shows their shape. Exa is the same HTTP form with no header; notebooklm-mcp is a local command from notebooklm-mcp-cli, which I installed as a uv tool. Here are the two entries, with the environment block left out:

```json
"exa": { "type": "http", "url": "https://mcp.exa.ai/mcp" },
"notebooklm-mcp": { "type": "stdio", "command": "notebooklm-mcp", "args": [] }
```

Today `claude mcp list` shows all three Connected, along with learn-toolkit's two Exa servers and Playwright's. learn-toolkit's Tavily server still fails with HTTP 401. That failure is my own unfinished step. learn-toolkit reads its keys from the plugin's config, kept in the system keychain, and I never entered the Tavily key there. Without it, `/learn` falls back to `tvly`, the Tavily command-line tool.

## The plugins on in every session

**superpowers** is a kit of working habits: brainstorm before building, write a plan, write tests before code. Its SessionStart text is one of the bigger context costs. I have since switched it off, and `/drive` never loads it. If you want it, install it from the official marketplace:

```prompt
/plugin install superpowers@claude-plugins-official
```

**claude-hud** is my status line. Install it in a session with these lines, typed one at a time:

```prompt
/plugin marketplace add jarrodwatts/claude-hud
/plugin install claude-hud
/reload-plugins
/claude-hud:setup
```

Or from the terminal, then `/reload-plugins` and `/claude-hud:setup` in a session:

```bash
claude plugin marketplace add jarrodwatts/claude-hud
claude plugin install claude-hud@claude-hud
```

I once made a second profile's HUD config a symlink to my main one. claude-hud will not open a config through a symlink and silently falls back to defaults, so give each profile its own copy.

**Trove** is my library app, where my books and manuscripts live, and it needs a Trove account. The `trove` command-line tool comes from Trove's installer, which the Trove skill names as `curl -fsSL https://heytrove.ai/install.sh | sh`; `trove login` signs you in.

The Trove plugin comes from that tool, not from GitHub. `trove setup` installs Trove into each coding agent it finds; for Claude Code that is the Trove plugin, which carries the Trove skill. `--status` shows where it went:

```bash
trove setup
trove setup --status
```

Most of the rest come from Anthropic's official marketplace with one pattern, where `{plugin-name}` is the plugin's name:

```prompt
/plugin install {plugin-name}@claude-plugins-official
```

**Playwright** gives the agent a browser. The plugin ships its own MCP definition, a single `npx @playwright/mcp@latest` call, so installing the plugin is the whole job. It was already on when I later re-checked browser tools, and I have not re-evaluated it since.

**security-guidance** and the Pyright and TypeScript language servers are on in every session, with no record of use. They are unmeasured and next to audit. **hookify**, which turns a plain sentence into a hook rule file, and **Vercel** I have since switched off. My notes on Vercel are about its command-line tool, not the plugin.

**typesafe** brings Jev, a model that returns typed judgments. In my setup I asked it to judge tasks: how risky a task is, how much effort it needs, and where to route it.

Before the trial I wrote the keep rule: at least 50 routing suggestions carrying my own verdict, at least half of them useful, or it goes.

The results were mixed. On 178 of my real tasks, I compared Jev with the planner that already made those guesses. Jev was slightly worse at spotting risky tasks and somewhat better at guessing effort.

Two checks went wrong. My first live gate had never called Jev at all, and a counter of agreements read 100% because it only ever logged agreements. The full story is in [the Jev trial post](/developer/blog/jev-typed-judge-trial/).

The plugin is switched off in my settings today. Jev stays in use for a few named jobs under that kill condition, through `jev-ask`, my own script: it is the middle tier when code cannot decide a yes or no, a choice of one from several, or a rating, and it is never the only gate on an action that cannot be undone. Nothing is promoted to it without 100 cases where I recorded my own verdict. To install the plugin from the terminal:

```bash
claude plugin marketplace add typesafe-ai/skills
claude plugin install typesafe@typesafe-ai
```

## Research and writing plugins

**learn-toolkit** is my own research plugin: one `/learn` command for three domains, tech, philosophy and Judaism, that runs one subagent per search backend. Each returns a digest, not raw pages, so the main session stays small.

Building it found two quiet failures: an old allowlist that hid some Exa tools, and the `"type": "url"` bug. After the fix, at the time, `claude plugin validate` passed, the skill linter scored 10 of 10, and the unit tests passed 14 of 14. The plugin is at version 2.2.1 today. Install it in a session:

```prompt
/plugin marketplace add yodem/learn-toolkit
/plugin install learn-toolkit@learn-toolkit-marketplace
```

Then enter the keys in the plugin's config, never in chat. Exa search works without a key:

```prompt
/plugin configure learn-toolkit@learn-toolkit-marketplace
```

To pull a newer version, run this from your home folder. Once, running it from another folder, the marketplace refresh re-cloned the folder my shell was in:

```bash
claude plugin update learn-toolkit@learn-toolkit-marketplace
```

**academic-writer** is my plugin for writing academic papers. From the terminal:

```bash
claude plugin marketplace add yodem/academic-writer
claude plugin install academic-writer@yodem
```

**video-studio** is my video plugin, scoped to the video folders as shown above. My marketplace entry was added under the repo's old name, hebrew-shorts, and the README still gives that name. GitHub now answers it with the renamed repo, yodem/video-studio, so both names reach the same place:

```prompt
/plugin marketplace add yodem/hebrew-shorts
/plugin install video-studio@video-studio
```

## Design tools after a bakeoff

The first design pass on this site drew box wireframes in a palette taken from design books, and I thought it was very bad. That sent me to Stitch, then to measuring every design route.

I built this site's home page five ways, scored each blind, with the score cap applied in code. Plain Opus with no design tool scored highest, 8.18, at $1.61. Stitch scored 7.87 at $3.62, and frontend-design 7.50 at $1.86. The whole run is in [the bakeoff post](/developer/blog/design-bakeoff-five-routes/).

The verdict I recorded: plain Opus, plus frontend-design, plus my specificity rule pasted into the brief. The rule is a check that palette and type do not land in a generic AI look, such as cream, serif and terracotta. Stitch is only for exploring on a canvas.

So frontend-design stays on. The three Stitch skill plugins, stitch-design, stitch-build and stitch-utilities, are installed and switched off today. For a real site I use my `/design-site` skill, which has a Stitch lane of its own. My settings register their marketplace from GitHub as `google-labs-code/stitch-skills`. I did not record the install lines I typed, so follow the Stitch README.

That README suggests the vercel-labs `npx plugins add` installer with `--scope project`. When I used that installer, it wrote to my user settings anyway, past my guard hook. My note says to run it only with a disposable home folder, so it cannot reach your real settings.

The plugins ship no MCP server, which is why the stitch server is registered on its own, with the HTTP line above. In use, Stitch rewrote the project's design system into its own, so the repo's DESIGN.md stays the source of truth. It also exposes `delete_project`; my notes say to give it a per-tool allowlist, and my user settings have no Stitch permission entry yet.

## What I dropped

**OrchestKit**, agent definitions plus an agent-router hook, went first: disabled, hook patch removed.

**Two plugins of my own**, one for labelling tasks and one for orchestrating agents, I simply stopped using. I removed them from every profile and deleted their Trove books.

Several plugins are installed and off today: code-review, code-simplifier, feature-dev, commit-commands, skill-creator, hookify, Vercel, typesafe, the three Stitch skills and a few others. The trim had put the first three on for every session; I turned them off later, and the audit page holds the reasons per item.

The old global CLAUDE.md also went. Its 40-row "MANDATORY" table routed tasks to plugins, some by names that were never skills. I rewrote it from 206 lines to 79.

## What worked and what did not

**What worked.** Scoping by folder, with connectors off by default; deterministic checks (`claude plugin validate`, `claude mcp list` and the `init` event), which found every silent failure; and measuring the design tools before keeping them.

**What did not.** MCP servers in `settings.json`, `"type": "url"` in `.mcp.json`, keys in the shell for a plugin that reads its own config, a symlinked HUD config, pasted heredocs, and a project-scope installer that wrote to user settings. Each failed with no error, leaving a session with less in it than I thought. Writing this page found one more of the same kind, in the other direction: academic-writer loading everywhere while its folder files suggested otherwise.

## Doing this on your own setup

Back to "Exa unavailable". The key and the plugin were right; the session did not have the server, and nothing said so. You can find that kind of gap in a few minutes.

**List what you think is there.** Run `claude mcp list`, and fix or remove every server that is not Connected.

**See what a session really loads.** Run the `init` check above, once in a project folder and once outside it, and compare it with what you believe is installed.

**Validate your plugins.** Run `claude plugin validate` on any plugin whose tools are missing.

**Give each item a home.** Off, one folder, or everywhere, and turn connectors on per session. Then check your user settings do not switch the folder-only ones back on.

The plugins next in line for that check are security-guidance, the language servers and academic-writer. Run the `init` check on your own setup before you install the next plugin; it takes one line, and it shows the session you actually have.
