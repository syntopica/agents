<p align="center"><img src="https://raw.githubusercontent.com/syntopica/agents/main/docs/images/hero.png" width="100%" alt="A white robot turns conflicting copies of a coding rule into matching instructions for Claude Code, Codex and Cursor"></p>

# agents

**Write rules and skills once for Claude Code, Codex and Cursor.**

[![CI on main](https://github.com/syntopica/agents/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/syntopica/agents/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/syntopica/agents/blob/main/LICENSE)
[![Node.js 22.13 or newer](https://img.shields.io/badge/node-%3E%3D22.13.0-43853d.svg)](https://github.com/syntopica/agents/blob/main/package.json)

You copy the same instructions into Claude Code and Cursor. A month later you
update the rule for shell scripts in Cursor to cover `.bash` files. The copy in
Claude Code still says `.sh` only.

Keep one rule in
[src/rules](https://github.com/syntopica/agents/tree/main/src/rules). The build
translates its file patterns for each client that supports them. You can compare
the results before installing anything in your editors.

For operational interfaces, the
[data and settings review](src/skills/core/design-quality/references/data-and-settings.md)
explains how to exercise long values and verify which records a setting affects.

`agents` is the repository for Rocket Agents. BRP is its workflow protocol and
router, which matches requests to procedures such as debugging or code review.

<p align="center"><img src="https://raw.githubusercontent.com/syntopica/agents/main/docs/images/how-it-works.png" width="100%" alt="Write one rule, build it, install it for each coding agent"></p>

## Try one skill in a temporary project

A skill is a folder of instructions and supporting files. Try the
[prose editor](https://github.com/syntopica/agents/tree/main/src/skills/core/prose-quality)
without building the plugin or changing your global settings.

Clone [this repository](https://github.com/syntopica/agents) with Git. From its
root, use a macOS shell to copy one skill into a temporary project and look up a
phrase it flags.

```bash
demo=$(mktemp -d)
mkdir -p "$demo/.claude/skills"
cp -R src/skills/core/prose-quality "$demo/.claude/skills/"
cd "$demo"
grep -A 1 'made a decision' .claude/skills/prose-quality/references/patterns.md
```

```text
**Weak verb phrases.** "made a decision" -> decided, "has the ability to" ->
can, "serves as" / "stands as" -> is.
```

That output comes from the skill's own pattern list. To try it with a model,
open this directory in Claude Code. Ask it to use `prose-quality` in detect mode
on "The team made a decision to retry the request." Look for a finding that
suggests "decided". You can discard the temporary project when you finish.

## Build for several clients

Use Git, Node.js 22.13 or newer and pnpm 12.28.0, the version pinned in
[package.json](https://github.com/syntopica/agents/blob/main/package.json).
Return to the root of the checkout. Installation sets up Git hooks there. The
build writes to the ignored `dist/` directory.

```bash
pnpm install --frozen-lockfile
pnpm run build
```

```text
...
. prepare$ lefthook install
...
Compiled rules for Cursor, Claude, Codex, Antigravity (Gemini), and Windsurf.
...
Every step passed; the new build is in dist.
```

Compare the two headers generated from
[one Bash rule](https://github.com/syntopica/agents/blob/main/src/rules/bash.mdc).
Both select the same files.

```console
$ head -n 5 dist/global/.cursor/rules/bash.mdc
---
globs: "**/*.sh,**/*.bash"
description: "Bash/Shell standards and refactor workflow"
alwaysApply: false
---
$ head -n 5 dist/global/.claude/rules/bash.md
---
paths:
  - "**/*.sh"
  - "**/*.bash"
---
```

## What you get

- **Rules for different clients.** Cursor keeps the original `.mdc` files.
  Claude Code gets Markdown with path filters. The build also writes rules for
  Windsurf and Antigravity.
- **Reusable skills.** Pick from the
  [public catalog](https://github.com/syntopica/agents/blob/main/llms.txt). The
  build checks rule references and rejects duplicate skill names.
- **A Claude Code plugin.** It bundles skills, agents and hooks.
  [Try the prompt router offline](https://github.com/syntopica/agents/blob/main/docs/ide-setup.md#try-the-router-offline)
  to see which skill it suggests.
- **A second review.** The `brp-reviewer` instructions ask the agent to rank
  findings by severity and give evidence for each. The build includes this
  reviewer in the Claude Code plugin and the Codex agent definitions.
- **Configuration checks.** With your own
  [machine manifests](https://github.com/syntopica/agents/tree/main/examples/machine),
  you can preview changes, check connectors and restore managed settings from a
  snapshot.

## Status and limits

Rocket Agents is a toolkit you build from source. The package is marked private
in `package.json`. CI builds and tests on macOS. The hooks use Bash and
Python 3. Linux and Windows have no CI coverage here.

Some skills need tools or accounts you configure separately. Check the
instructions in each skill before you use it.

The build creates no Cursor plugin. For Codex it generates an `AGENTS.md` index.
The separate `default.rules` file starts with no command rules. CI checks the
generated files. You still need to check what your client loads.

For a few instructions in one project, keep them in the instruction file your
client already reads. For a check that must pass before you merge, use CI. An
agent can ignore instructions, and the Stop hook lets a timed-out check pass.

## Privacy and safety

The build reads local sources and needs no model or conversation archive. pnpm
can download packages. If you add private skills, the build copies them into the
plugin. Review the bundle before you share it.

Global installation can replace files in several clients. Back up your rules
first. If you already linked a client to `dist/`, rebuilding changes what it
sees.

The plugin hooks can read prompts, shell commands and the current session
transcript. They store local session markers and can run the project's own
checks. Only enable them in projects you trust. Your client can send context and
check failures to its model provider. Project checks can contact other services.

## Where it fits in Syntopica

The public build and the example skill work on their own. For optional
conversation history, [Scribe](https://github.com/syntopica/scribe) captures and
transfers your sessions. [Atrium](https://github.com/syntopica/atrium) indexes
it and lets the context skills search it through your own configuration.

## Documentation

| Guide                                                                                                                        | What it covers                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [Client setup](https://github.com/syntopica/agents/blob/main/docs/ide-setup.md)                                              | Build outputs, global installation, diagnostics and private configuration                  |
| [Shared plugin settings](https://github.com/syntopica/agents/blob/main/docs/ide-setup.md#shared-plugin-settings)             | Preview plugin changes once per shared settings file and resolve conflicting profile flags |
| [Architecture](https://github.com/syntopica/agents/blob/main/docs/architecture.md)                                           | How the compiler, client adapters and snapshots work                                       |
| [Connector authentication](https://github.com/syntopica/agents/blob/main/docs/runbooks/claude-connector-authentication.md)   | Checking a connection under the right profile                                              |
| [Names](https://github.com/syntopica/agents/blob/main/docs/adr/0001-rocket-agents-repository-family.md)                      | Rocket Agents and BRP                                                                      |
| [Public and private data](https://github.com/syntopica/agents/blob/main/docs/adr/0002-public-engine-and-private-instance.md) | What belongs outside this repository                                                       |
| [Repository standard](https://github.com/syntopica/agents/blob/main/docs/agent-ready-repo-standard.md)                       | Writing project instructions for agents                                                    |
| [Contributor guide](https://github.com/syntopica/agents/blob/main/docs/contributing.md)                                      | Source files, build checks and tests                                                       |

## Contributing

Read
[CONTRIBUTING.md](https://github.com/syntopica/.github/blob/main/CONTRIBUTING.md)
before proposing a change. `pnpm run check` runs type, format and lint checks,
rule and skill validation, the tests, the code quality checks and the dependency
audit, and changes no source file. `pnpm run format` and `pnpm run lint:fix` are
the commands that write. Report bugs in
[Issues](https://github.com/syntopica/agents/issues). For a security problem,
follow [SECURITY.md](https://github.com/syntopica/.github/blob/main/SECURITY.md)
and use the
[private reporting form](https://github.com/syntopica/agents/security/advisories/new).

## License

[MIT](https://github.com/syntopica/agents/blob/main/LICENSE)
