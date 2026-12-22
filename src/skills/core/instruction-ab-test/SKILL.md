---
name: instruction-ab-test
description:
  Tests whether an instruction change improves or degrades the work, by scoring
  both versions against the project's own checker. Trigger when an instruction
  file is about to be rewritten, shortened, merged or deleted, when prose is
  suspected of duplicating a linter, or when a guidance change needs evidence
  before it ships. Do not use for code changes that a test suite already covers,
  for one-off wording fixes with no behavioural claim, or for choosing between
  models.
allowed-tools: Read, Grep, Glob, Bash, Write, Edit
argument-hint: [rule-or-skill-path]
---

# An instruction is a change to behaviour, so measure it like one

Prose in a rule file is code that runs on every session. Rewriting it on taste
is shipping an unmeasured change to every future task. Three measurements on
2026-09-18 produced three different right answers for the same question, and
none of them was the one predicted beforehand: TypeScript prose was replaced,
Rust prose was left alone, and Python prose was corrected by a single line. Any
of the three applied to the others would have made the repository worse.

## The gate

**Do not rewrite, shorten, merge or delete an instruction on the strength of an
argument.** Run both versions over the same tasks, score them with the checker
that will judge real work, and keep whichever wins. If the change cannot be
measured, say so and leave it alone.

## Workflow

1. State the claim as an outcome the checker can decide: fewer findings, fewer
   files, fewer tokens. "Clearer" is not a claim.
2. Build the arms. One is the current text, one the proposed text, each stripped
   of frontmatter. Change ONE thing between them; two changes give an
   uninterpretable result.
3. Write tasks the instruction is supposed to govern -- three at the very least,
   more when the effect is small. Include the traps the repository has actually
   hit, not toy problems.
4. Run each arm over each task with `claude -p` on the model that will follow
   the instruction, in a fresh fixture per run: `--setting-sources project`,
   `--strict-mcp-config`, `--output-format stream-json`, and the arm's text as
   the fixture's `CLAUDE.md`, hook, skill or `--append-system-prompt`, whichever
   way it ships.
   `~/p/docs/experiments/2026-12-22-opus-5-6-instructions/run_cell.py` is a
   working runner. An arm told to read configuration needs a REAL project of
   that language to read. Use `codex exec` only to measure an instruction Codex
   will follow, and only with the owner's yes for that number of runs.
5. Score by running the project's own checker on the produced files. Confirm the
   scoring works before believing it, per the positive control below.
6. Re-measure the text as it will actually ship, not the laboratory variant.
7. Attack the result with an adversarial pass before acting on it (below).

## The traps, each of which invalidated a result before it was caught

**Score the files the model actually wrote.** The first Rust harness created its
own crate with an empty `src/lib.rs` and ran the checker there, while the arms
had written to `crates/<name>/src` and `src-tauri/src`. Five of six scores
examined no submitted code and reported a clean 0. Find the crate or package
root the output produced and score there.

**Judge by the same configuration the arm was told to read.** The first Python
harness used a stricter `codeality-py.toml` than the one in the project the arms
read, inventing 13 `BPY006` findings against code that was correct for its
target. The judge and the instruction must agree on what the rules are.

**Prove the checker can fail.** A harness that reports 0 may be scoring nothing.
Plant a deliberate violation, confirm it is reported, remove it. The Rust judge
was only trustworthy once a planted file returned `4 errors`.

**Subtract only artefacts of the bench.** Directory names chosen for the bench
tripped `check-file/folder-naming-convention` identically in every arm, so it
cancels. Anything that does not appear equally in all arms is a result, not
noise.

**A bench with generated code cannot live inside the repository it judges.** A
copy left under the tree failed `check:ci` with 40 parse errors.

**Contain the runs, and check the containment.** An agent in a fixture still
reaches the real machine. Wrap it in `sandbox-exec` with writes denied to the
real checkouts, and replace tools with outside effects (`gh`, `trash`, `codex`)
by logging shims. Claude Code restores a shell snapshot that overrides `PATH`
and `ZDOTDIR`, so prepend the shims through `CLAUDE_ENV_FILE` and confirm the
shim log records a call. Deny reads of the real checkout too, and give each arm
its own fixture directory: on 2026-12-22 a memory-index bench kept one arm's
index file in every arm's directory, and the other arm read it in 29 of 57 runs.
A shim answers plausibly: one that returned an error for `gh issue view` changed
the task in every arm.

**Prove the instruction loads, with a codeword.** Add a line with a codeword to
the arm's text, ask for it without tools, and require it in the reply. On
2026-12-22 more than 100 runs compared two `CLAUDE.md` texts that were never
loaded: Claude Code 2.1.356 skips `CLAUDE.md` in a directory under
`/private/tmp`. Fixtures go under `$HOME`. Input tokens per turn equal to the
empty arm are the same warning.

**Zero in every arm is a broken task until a trace says otherwise.** On
2026-12-22 three of eleven tasks scored 0 everywhere because `printf "..."` had
executed the backticks in the fixture text, or a shim had answered nothing. Read
one failing run per arm before counting it.

**A rule that defers to a skill is measured with that skill installed**, as it
ships: on 2026-11-12 a shortened rule lost without its skill and tied with it.
Grep the logs for each arm's skill reads before trusting the isolation.

**When Codex is the target**, a script does not inherit the zsh `codex` function
that drops the API key: write `env -u OPENAI_API_KEY codex ...` so no run bills
it. Set `$HOME` and `$CODEX_HOME` to an empty directory holding only `auth.json`
and the model keys of `config.toml`; Codex still downloads remote plugins there.
Give it `< /dev/null`, or it waits on stdin until the timeout, and
`--skip-git-repo-check` outside a repository.

**A rewritten prompt is not yet behaviour.** When the instruction guides an
agent that writes prompts for other models, also run each rewritten prompt on
the target model as an agent in a fixture, and add the unrevised prompt as a
third arm. If that arm passes too, the fixture cannot fail and the result is a
ceiling, not a tie. On 2026-12-20 every verification and finishing fixture hit
that ceiling; only the "never" fixture separated (unrevised 0/6). Read the
traces before trusting a trace metric: agents write a file and run the tests in
one shell call, which an "edit before test" index comparison scored as untested.

## The adversarial pass is not optional

Hand the bench and the claims to a fresh read-only session that has not seen
your conclusions argued (a Claude subagent; Codex only with the owner's yes) and
ask it to show they are wrong, not to review them. Name the confounds to hunt:
what differed between arms besides the instruction, whether the scoring was
valid, what the sample size actually supports, whether retried or timed-out runs
bias the cost figures, and whether the causal story was fitted after the fact.
Require a verdict of SUPPORTED, OVERREACHED or UNSUPPORTED per claim.

It earns its cost. On its first use it found that the Rust judge had scored
empty crates, which had already been written into a rule and committed; that a
29% cost claim omitted a matched task; and that a printed "tokens used" counter
is not total or monetary cost because it excludes cached input. Verify each
finding yourself before accepting it -- one of its objections was wrong -- but
do not ship a conclusion it has not seen.

## What the result licenses

A win on three tasks is a reason to change one instruction, not a law. State the
sample with the claim, and never apply a result to a second rule by analogy: the
three languages measured on the same day disagreed. Write the number and the
date into the rule so the next reader can tell a measurement from an opinion.

## Self-healing and self-improvement

When a step here fails during use, fix the immediate problem, establish what
changed with evidence, then edit the failing section in this file in the same
session. Replace the stale instruction rather than appending a second version
beside it. When a run succeeds and a new harness trap appears, add it to the
traps above and delete any step that has never mattered.
