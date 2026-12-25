---
name: model-refresh
description: >-
  Updates the model registry and the guidance that depends on it. Trigger when
  the daily round reports a PROBLEM MODEL_* line, when a Claude or Codex model
  ships or changes its defaults, when the owner switches a default model or
  effort, or when a prompt targets a model the registry does not list. Do not
  use for ordinary prompt edits that only read the registry (that is the
  model-prompting rule), or for choosing a model for one task.
---

# Model refresh

`references/current-models.md` is the single place that names the models in use,
their effort defaults, their official prompting pages and their quirks. Rules
and skills point to it instead of naming models, so a refresh edits the registry
and touches other files only when a durable pattern changed. The daily round's
`step-models.sh` (in `~/p/bin/daily`) compares it with the live sources every
day.

## When the daily round flags drift

- `MODEL_NEW_CLAUDE` / `MODEL_NEW_CODEX`: a model shipped. Run the procedure.
- `MODEL_CODEX_CONFIG <host>`: a Mac's `~/.codex/config.toml` disagrees with the
  registry. If the owner changed it, update the registry; otherwise restore the
  config from the registry (back it up first). Codex models change only by the
  owner's decision.
- `MODEL_REGISTRY_STALE`: nothing shipped, but the pages may have changed. Run
  steps 2 and 3 and bump `verified`.

## Procedure

1. **Read the live state.** Claude Code: `claude --version`, the model table in
   the bundled `claude-api` skill, and
   https://code.claude.com/docs/en/model-config. Anthropic: the models overview
   page and each model's prompting page, through the claude-platform docs tools
   (`search_docs`, `get_doc`). Codex: `codex debug models` (a listing, not a
   model run), `~/.codex/config.toml` on both Macs, and
   https://developers.openai.com/api/docs/guides/latest-model.
2. **Diff against the registry.** For each model in use: ID, prices, effort
   default (API and Claude Code), what thinking and `tool_choice` accept, and
   every behaviour the prompting page says to tune. Record each changed claim
   with its URL and the date read.
3. **Update the registry.** Edit the machine-readable block (`verified`,
   `claude_known`, `codex_known`, configured models and efforts) and the
   per-model notes. Keep owner decisions as they are unless the owner changed
   them.
4. **Check the durable rule.** Open `src/rules/global/model-prompting.mdc`. If a
   new page contradicts a pattern there, or adds a cross-model pattern, the rule
   changes too, and that change goes through `instruction-ab-test`: old text
   against new, one change per arm, the shipped text re-measured. A change that
   cannot be measured is reported, not shipped. Model-specific facts stay in the
   registry.
5. **Sweep for stale names.** Grep `src/` here, `~/p/dotfiles/agent-guidance`,
   `~/p/rocket-agents-library/skills/codex`, the Brain topics
   `frontier-model-prompting` and `cli-offload`, and the Claude memory index for
   the old IDs. Run `/doctor prompt-audit` in Claude Code on the guidance repos.
6. **Ship.** Follow this repository's shipping sequence (`AGENTS.md`), then the
   other repositories' own commit rules, and confirm each with
   `git log origin/main -1`. Rerun `~/p/bin/daily/step-models.sh <logdir>` and
   expect only OK lines.

## Fixed constraints

- Codex runs only the configured default model; tune effort, never the model.
  Ask the owner before a Codex launch they did not request, with the run count.
- A model refresh never changes which model a client uses by itself; it records
  what the owner configured.

## Self-healing and self-improvement

When a step fails during use, such as a page that moved, a catalog command that
changed its output, or a daily check that reported a false PROBLEM, fix the
immediate problem, establish what changed with evidence, then edit the failing
step here and in `step-models.sh` in the same session. Replace the stale line
rather than adding a second one beside it. When a refresh succeeds and taught
something, add it to the procedure and delete any step that has never mattered.
