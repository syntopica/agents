# Client setup and diagnostics

Start with the [build example](../README.md#build-for-several-clients). The
[contributor guide](contributing.md#checks) covers full verification. Neither
step installs user-level client configuration.

## Inspect the build

| Output                     | Contents                                                                   |
| -------------------------- | -------------------------------------------------------------------------- |
| `dist/global/`             | Client rule files, including hidden directories for Cursor and Claude Code |
| `dist/markdown/`           | Instruction indexes and the combined rule text                             |
| `dist/skills/`             | Claude skills from `src/skills/` with generated rule references            |
| `dist/skills-portable/`    | Skills without Claude-specific metadata                                    |
| `dist/skills-antigravity/` | Skills with rule paths for Antigravity                                     |
| `dist/agents/codex/`       | Codex agent definitions in TOML                                            |
| `dist/plugins/claude/`     | Claude Code plugin with its own copies of the skills, agents and hooks     |

Leave `AGENTS_INSTANCE_SKILLS_DIR` unset for a public build. If you set it, the
compiler includes skills from that directory and reads its optional
`skill-rules.map.json`. Your installed list can then differ from
[llms.txt](../llms.txt), which lists only public skills.

## Try the router offline

After building, run just the prompt hook from the checkout with Bash and
Python 3. It reads one synthetic prompt from standard input. It does not start
Claude Code, call a model or run the suggested skill.

```bash
printf '%s\n' '{"prompt":"Write a README"}' | bash dist/plugins/claude/hooks/user-prompt-skill-router.sh
```

```text
{"hookSpecificOutput": {"hookEventName": "UserPromptSubmit", "additionalContext": "Use the brp-docs skill: write for a future reader who lacks this session's context."}}
```

The router matches the word `README`. An unmatched prompt can produce no output.
When the client supplies a session ID, the router records which suggestions it
has made in a temporary file so it can skip repeats.

Some suggestions name a skill that another project publishes, such as
`frontend-design`, `tadu-work`, `orca-cli` or the `superpowers:` skills. This
repository does not install them. To list the suggestions your client cannot
follow, run `pnpm run library:router-audit`.

## Global installation

Each linker can change several clients. Review the
[rule destinations](../scripts/lib/link/constants/IDE_RULE_TARGETS.ts) and
[skill destinations](../scripts/lib/link/constants/IDE_REGISTRY.ts) first. Back
up existing files. The rules linker can replace the Codex command policy. It
backs up edited copies before replacement.

| Command                | Effect                                                                        |
| ---------------------- | ----------------------------------------------------------------------------- |
| `pnpm run rules:link`  | Installs generated rule outputs into supported clients                        |
| `pnpm run skills:link` | Stages canonical skills and distributes client adapters and agent definitions |
| `pnpm run hooks:link`  | Installs managed hook scripts and integrations                                |

The `sync` script installs dependencies, builds, runs checks and runs all three
linkers. The `update` script updates dependencies first and then runs `sync`.
Both change your agent environment. Contributors must follow the authorization
rules in [AGENTS.md](../AGENTS.md) before running any installer.

The canonical skill directory is `~/.agents/skills`. Claude uses the Claude
bundle; portable output supports other clients. Codex consumes canonical skills
and generated custom agents. The registry in
`scripts/lib/link/constants/IDE_REGISTRY.ts` defines target paths and
strategies. Support varies by capability; a rules adapter does not imply a
plugin adapter.

Codex skill trimming follows the curated Claude skill links. Explicit skill
exclusions outside the generated configuration block survive regeneration. An
unreadable selection or library aborts trimming before any configuration write;
an absent selection is not treated as an empty one.

When Codex has a configuration file, `hooks:link` also checks its native BRP
hook registrations. Copying hook scripts does not register or trust them. A
missing, disabled, or untrusted registration fails the check without changing
native registrations or unrelated handlers.

## Claude Code plugin

The plugin root is `dist/plugins/claude/`. Its manifest is
`.claude-plugin/plugin.json` beneath that root. A skill names its rules as
`@rules/<path>`: they are the files under the plugin's `rules/` folder. Claude
Code does not load that folder on its own. Inspect `hooks/hooks.json` before
loading the plugin. The Stop hook can read the session transcript and run a
project's declared check after edits. It can return the end of a failed check's
output to the client. A timeout or a missing timeout utility can leave you
without a result. Follow the
[Claude Code plugin documentation](https://code.claude.com/docs/en/plugins) to
load a local plugin or install through a marketplace.

The BRP router keeps plan, implementation, test, debug, fix, refactor, and
review procedures in workflow references. Those procedure names are not separate
installed skills.

## Private instance

The public repository includes the policy code, client adapters, schemas and
tests. You supply the settings for your machine.

The sanitized manifests under `examples/machine/` describe MCP servers,
connector health expectations, and security configuration. Copy examples into a
private instance and adapt them before inspecting a plan. Example servers are
illustrative; install executables and configure their paths before declaring
them required.

Keep account identities, customer lists, authentication state, machine
manifests, private guidance, conversations and operating history outside the
public files. Machine commands accept `--instance <directory>`. Without that
option they use `AGENTS_MACHINE_DIR`, then `machine/` in the checkout. That
local directory is ignored. Keep credentials in approved storage and reference
environment variables from manifests.

Inspect an instance with `pnpm run machine:diff` and the relevant flags. Apply
and rollback are separate mutations. Review the plan, snapshot behavior, and
authorization before invoking either. A public example is not an approved
configuration for an existing machine.

## Shared plugin settings

When two profiles link to the same `settings.json`, use the same enablement
value for each plugin in both profiles in `plugins.json`. Set
`CLAUDE_SECONDARY_CONFIG_DIR` to the secondary directory name under your home if
it differs from the default. With the instance directory configured, preview
changes from the checkout.

```sh
pnpm run machine:diff -- --domain plugins --json
```

The planner resolves symbolic links and schedules each shared enable or disable
once through the primary profile. Independent files retain separate operations.
When both profiles request different states for a shared file, the plugins
domain fails before running plugin commands. Align the manifest flags and repeat
the preview. A missing manifest skips this domain. Check the instance path if
that happens.

After an authorized apply, repeat the preview. A matching plugin needs no
further enable or disable. Manual version pins can remain in the report. Use
`pnpm run machine:diff -- --help` or `pnpm run machine:apply -- --help` to
inspect the available flags without applying changes.

## Diagnostics

| Command                      | Reports                                                  |
| ---------------------------- | -------------------------------------------------------- |
| `pnpm run agents:doctor`     | Clients and managed capabilities                         |
| `pnpm run connectors:doctor` | Connector registration, ownership, and authentication    |
| `pnpm run hooks:doctor`      | Native Codex BRP hook registrations and trust            |
| `pnpm run guidance:doctor`   | Canonical guidance, live targets, and accepted-run state |
| `pnpm run machine:diff`      | Proposed machine changes                                 |

Flags select an instance, profile, or JSON output as each command supports.
Reports can fail when required configuration or executables are absent.

Client lifecycle distinguishes `active`, `provisioned`, and `unavailable`. An
`unsupported` capability has no compatible adapter. The private manifest
determines required capabilities and connectors.

Use the [authentication runbook](runbooks/claude-connector-authentication.md)
for account-local authentication.

## Canonical guidance

Private guidance contains `shared.md`, `claude-overlay.md`, and
`codex-overlay.md`. Reconciliation renders provider targets from those sources.
Keep identity rules, client lists, standing authority, and operating history
there.

The generated rule inventory is a routing layer. Open relevant full rule
sources; another client's import syntax does not activate a rule loader.

### Review a reconciliation proposal

`guidance:sync --proposal-output <file>` saves a validated proposal and reports
its SHA-256 without installing guidance or creating an accepted-run snapshot.
The destination must be a new file in an existing owner-private directory. The
proposal contains private guidance and target paths; keep it outside this public
repository.

Apply reviewed bytes with `--apply-proposal <file> --proposal-sha256 <hash>`.
Application checks the exact file hash, target paths, policy, and original
source hashes before using the snapshot-backed writer. Changed inputs, tampered
files, proposals older than 24 hours, and conflicting modes are rejected.
Applying a proposal does not run the reconciliation agent again.

The existing `--dry-run` mode validates without saving a proposal. Published
guidance adoption still refuses to replace locally edited instruction files.

## Verification without installing client configuration

Repository tests exercise apply and linker behavior against temporary fixtures.
Use `pnpm run check` for that verification. Select focused test scripts from
`package.json` when investigating one area. Live installation and account
authentication are separate actions.
