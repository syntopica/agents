# Current models registry

The one place that records which models this setup runs and what their official
docs say to tune. Rules and skills point here instead of naming models
themselves, so a model change edits this file and nothing else, unless a durable
pattern changed too. The daily round (`~/p/bin/daily/step-models.sh`) compares
the block below with live sources and reports `PROBLEM MODEL_*` when they
diverge. Update it with the `model-refresh` skill.

## Machine-readable state

Edit these lines by hand; the daily step reads them with `sed`. Lists are
space-separated.

```text
verified: 2026-12-20
claude_code_model: claude-opus-5-5
claude_family: claude-opus-5-5 claude-fable-5-2 claude-sonnet-5-5 claude-haiku-5-5
claude_known: claude-fable-5 claude-fable-5-1 claude-fable-5-2 claude-haiku-3 claude-haiku-3-5 claude-haiku-4-5 claude-haiku-5-5 claude-mythos-5 claude-mythos-5-1 claude-mythos-5-2 claude-opus-3 claude-opus-4 claude-opus-4-1 claude-opus-4-5 claude-opus-4-6 claude-opus-4-7 claude-opus-4-8 claude-opus-5 claude-opus-5-5 claude-sonnet-3-5 claude-sonnet-3-7 claude-sonnet-4 claude-sonnet-4-5 claude-sonnet-4-6 claude-sonnet-5 claude-sonnet-5-5
codex_model: gpt-6.3-astra
codex_effort: medium
codex_plan_effort: high
codex_known: gpt-6.3-astra gpt-6.2-astra gpt-6.2-sol gpt-reserve gpt-6.1-terra gpt-6.1-sol gpt-6-astra gpt-6-sol gpt-6-luna gpt-5.6-sol gpt-5.6-terra gpt-5.6-luna codex-auto-review
openai_latest_page_model: GPT-6.3
chatgpt_web_model: GPT-6.3 Astra
```

`chatgpt_web_model` is the label of the ChatGPT web model picker entry that
`design-quality`'s `chatgpt_propose.py` selects in every new chat. The account's
"Predeterminado" entry was GPT-6.2 Sol on 2026-12-21, so an unselected chat ran
the older model.

`claude_known` is every model ID on the Anthropic models overview page;
`codex_known` is every slug `codex debug models` lists. A new entry on either
list is what tells the daily round that a model shipped.

## Owner decisions that outlive model changes

- Codex runs only the configured default model (`codex_model`) for every run,
  reviews and mechanical passes included. Tune effort, never the model; at
  capacity, stop and report. Decided 2026-12-20 after the owner measured
  gpt-6.3-astra about 3x cheaper per task than gpt-6.2-sol. A new Codex model
  becomes the default only by the owner's decision, never by this registry.
- Every Codex launch needs the owner's approval with a run count.
- Claude Code runs whatever the account default is (`default` alias); the main
  lever is effort, set per session or per subagent.

## Claude (Anthropic)

Prices per million tokens, input/output. All four: 1M context, 128K output,
adaptive thinking only (`budget_tokens` returns 400), forced `tool_choice`
`any`/`tool` returns 400 on Opus 5.5, Sonnet 5.5 and Fable 5.2.

### Claude Opus 5.5 (`claude-opus-5-5`) - Claude Code default

- $4/$20. Effort default `medium` in the API and Claude Code; `low` is close on
  coding; `xhigh`/`max` only with a measured gain. Thinks more per level than
  Opus 5. Thinking cannot be disabled.
- Opus 5 prompts work as a starting point; re-test the Opus 5
  counter-instructions (conciseness, scope, narration) instead of carrying them.
- Unattended runs stop after a progress report: use the four-stops paragraph
  from the page, only where nobody is in the loop.
- Frontend: name the specific patterns to avoid, then extend the list.
- Page:
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5

### Claude Fable 5.2 (`claude-fable-5-2`)

- $8/$40. Effort default `high` in the API, `medium` in Claude Code. `low` for
  quick, well-specified and high-volume work; `high` for long unattended runs;
  `xhigh` only measured.
- Stops early at `low`/`medium`: "Finishing work" text. Follows "never" rules as
  absolute; built-up cautions in memory make it ask for needless approvals.
  Ownership sentence raises refactoring and tokens (+70-80%); leave it out where
  the user wants minimal change. Hard style limits make prose choppy.
  "Communicating clearly" text for final reports.
- Page:
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2

### Claude Sonnet 5.5 (`claude-sonnet-5-5`)

- $2/$10. Effort default `high` in the API, `medium` in Claude Code; levels
  recalibrated from Sonnet 5. Agentic coding: `medium` for well-specified,
  `high` for harder. Thinking off only via `between_tools`.
- At `low`: may report code done without a check (add the real-check paragraph).
  At `low`/`medium`: checks in early (keep-working paragraph). At `xhigh`/`max`:
  self-started review rounds and reviewer subagents (stop-and-report paragraph).
  Remove tool-discouraging lines.
- Page:
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5

### Claude Haiku 5.5 (`claude-haiku-5-5`)

- $0.10/$0.50 up to 100K-token prompts. Effort default `medium`; `low` for chat
  and high-volume; `high` for strict instruction following. No server-side
  fallback.
- At `low`/`medium`: may skip checks (real-check paragraph); long agent prompts
  at `low` stop early (keep-working paragraph). With a search tool, give today's
  date.
- Page:
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5

### Claude Code specifics

- Model and effort: https://code.claude.com/docs/en/model-config (all four
  default to `medium` in Claude Code; precedence `CLAUDE_CODE_EFFORT_LEVEL`,
  `/effort`, `--effort`, settings, model default).
- Instruction files: https://code.claude.com/docs/en/memory (CLAUDE.md under 200
  lines; `/doctor prompt-audit` finds instructions written for older models).
- Skills: https://code.claude.com/docs/en/skills (SKILL.md under 500 lines;
  description plus `when_to_use` cut at 1,536 characters).
- Subagents: https://code.claude.com/docs/en/sub-agents (inherit the session
  model unless `model` is set; `effort` frontmatter).

## Codex (OpenAI)

### gpt-6.3-astra - the only Codex model in use

- `model_reasoning_effort = "medium"` and `plan_mode_reasoning_effort = "high"`
  in `~/.codex/config.toml` on both Macs. API default is `medium`; OpenAI says
  to evaluate `medium` and `high` for agentic coding and use `xhigh` only when
  evals show a benefit.
- Prompting: start from the existing prompt and remove broad formatting, style
  and frontend instructions one at a time; define how to verify unsupervised
  work; finish the unblocked part when a blocker hits; progress update about
  every 60 seconds.
- Pages: https://developers.openai.com/api/docs/guides/latest-model,
  https://developers.openai.com/api/docs/guides/reasoning
- AGENTS.md discovery:
  https://learn.chatgpt.com/docs/agent-configuration/agents-md
  (`project_doc_max_bytes` 32 KiB by default; one file per directory, root
  first).
