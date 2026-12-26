# propose mode: brief template, prompt and command

## `docs/ui-brief.md` template

Keep it under a page. The model reads it before every screenshot.

```markdown
# UI brief: <app name>

## What the app is for

<One paragraph: the job the product does, in the user's words.>

## Who uses it

- **<Role, e.g. administrator>**: <what they come to do, how often, on which
  device, how expert they are>.
- **<Role, e.g. end customer>**: <same>.

## Screens

- `<route>`: <the job this screen does, who uses it, the action they take most>.

## Constraints

- <Design system, brand, stack or legal limits the redesign must keep.>
```

## `components.md` format

One per run, written from the source and the live page, not from the screenshot.
Group by screen, keep the screen's order top to bottom, and give every component
the same five lines. Mark hidden ones `(hidden at rest)` and name the screenshot
that shows them open, if any.

```markdown
## `/admin/events/<id>/orders` (desktop-orders.png, phone-orders.png)

### Status chips: "Todos 1 · Pagados 1 · Pendientes 0 · ..."

- Shows: one chip per quick order status with its count for the current search.
- Does: each chip is a link that filters the list by that status and resets to
  page 1.
- Data: order counts per status, following the search and the paid-day filter.
- Used by: the organiser answering "did X pay?", several times a day near the
  event.
- States: zero counts stay visible; on a phone the row scrolls sideways.

### Order summary panel (hidden at rest; desktop-panel.png)

- Shows: buyer and contact, amounts, each ticket with its holder and state,
  payment timeline, mails sent, refund entry point.
- Does: opens beside the list when the buyer's name is clicked; resend tickets;
  link to the full order.
- ...
```

Write the purpose a person would state ("answers a buyer's support question
without leaving the list"), not the markup ("a fixed aside"). A component whose
job you cannot find in the source is listed with "job unclear" rather than
guessed.

## Prompt

Fill the placeholders and save it as `prompt.md` in the run directory. Send it
in English whatever the person's language; the critique comes back in the
person's language.

```text
You are a senior product designer. Improve the UI of the screens in this
directory for the people who actually use them.

Read first:
- brief.md: what the app is for, who uses it and what each screen is for.
- components.md: every component of each screen, what it shows, what it does,
  who uses it and its hidden states. Trust it over your reading of the
  screenshots: a component it lists must survive in your proposal, merged,
  moved or restyled, unless you say why it should go.
- The screenshots (*.png, full-page captures; desktop and phone): <list each
  file with its route and the job of the screen>.
- The source of these screens, read only: <paths in the repository>. Use it to
  know which data and features really exist. Do not modify any file outside
  this directory.

Method:
1. Search the web for 3-4 mature products that already do this same job,
   market leaders that have spent years on it, and have run into the edge
   cases this screen will meet. For each: the URL, the pattern it settled on,
   and the hard case that pattern handles. Then say which patterns fit this
   app's users, brand and data from brief.md, which do not and why, and how
   you adapt them. The goal is their hard-won solutions fitted to us, not a
   copy of any of them.
2. Critique the screens from the seat of the user in brief.md: wasted space,
   irrelevant or badly ordered content, missing explanation, a primary action
   that does not stand out, too many controls, wrong or misleading states. Each
   point must name something visible in a screenshot.
3. Propose a change of approach, not touch-ups: how this screen should work for
   that user, in two or three sentences. Then the concrete changes, ranked by
   how often the user hits each problem.
4. Generate one mockup image per screen with your image generation tool,
   desktop width, showing the interface as you imagine it should be: your own
   vision built from step 3 and the adapted patterns, free to change layout,
   structure and flow, not a restyle of the current screen. Keep the brand
   identity (logo, colours, type) and every real feature; use plausible data
   and label the image "Conceptual mockup". Save each as mockup-<screen>.png in
   this directory.

Write the critique to critique.md in <language>, with these sections: Change of
approach, Problems, Proposal, References and adapted patterns, Mockups (file
names). Do not invent
features the product lacks without marking them "new". Finish by printing the
paths of the files you wrote.
```

For "usando claude", drop step 4 from your own work and send Codex only the
mockup step, with `critique.md` already written: "Read brief.md, critique.md and
the screenshots, then do only this: <step 4>".

## Command

Run it from the run directory. It needs the network for research and images. The
screenshots go in with `-i` as well as on disk. Keep the prompt before the `-i`
flags: `-i` takes several files, so a prompt after it is read as an image.

First read the `codex` skill's fast path and build `codex_mcp_args` in the same
shell. Continue only when its CLI preflight reports `No enabled MCP servers`.
The empty-map override and a fixed Atrium-only override do not establish
isolation from configured servers, plugins and apps.

```bash
codex --search exec --skip-git-repo-check --yolo "${codex_mcp_args[@]}" \
  "Read prompt.md in the current directory fully and execute it." \
  -i desktop-<screen>.png -i phone-<screen>.png \
  < /dev/null > codex.log 2>&1
```

Run it under `timeout 1200` and wait for it. Inside Orca (`ORCA_TERMINAL_HANDLE`
set) delegate it instead as a supervised interactive worker, so the owner sees
Codex's own TUI in a tab and can type into it: `orca orchestration run-create`,
then
`orca orchestration worker-start --spec "Read prompt.md in <run-dir> fully and execute it." --worktree current --agent codex`,
then `orca orchestration check --wait --types "worker_done,escalation,question"`
(full loop in the `codex` skill). The same holds for redirect mode (owner
request, 2026-10-15). Generated images are first written under
`~/.codex/generated_images/<session>/` and copied by Codex to the requested
path. If a `mockup-*.png` is missing, look there before re-running. To fix a
mockup, `codex exec resume <SESSION_ID>` with the rejection, not a new run.

## ChatGPT (web) instead of Codex

"usando chatgpt" drives chatgpt.com in Orca's embedded browser; it takes no
focus from the real Chrome. Which Orca profile holds the ChatGPT login moves: on
2026-10-18 it was `pxpotion`; on 2026-10-19 that profile no longer existed and
`default` (imported from Chrome) was logged in. List the profiles with
`orca tab profile list --json`, open chatgpt.com in the likely one and check for
a `.ProseMirror` composer before a run, then pass its id as
`CHATGPT_ORCA_PROFILE` (unset means `default`). A "timed out waiting for the
composer" means the page is still loading or the chosen profile is logged out.
ChatGPT cannot read the repository, so its `prompt.md` inlines the brief and
`components.md` (the whole inventory, under its own heading, in the first
message), drops the "source of these screens" bullet, and asks for the mockups
"in this same reply" instead of as files. Ask for the written sections before
the images: on 2026-10-15 two of three runs answered with mockups only and no
text, which then took a follow-up message in the same chat. Split the prompt in
two the same way for research: the first message carries the brief, the
screenshots and only the research step (method step 1); the critique and the
mockups go as a `--followup` once the answer names at least four products with
sources. A single prompt that asks for everything lets ChatGPT skip the
research, as it did on 2026-11-25. An existing market study goes with that first
message as one Markdown attachment, without private data (a 25,000-word file
uploaded on 2026-12-26). Then:

```bash
timeout 4000 /opt/homebrew/bin/python3.13 -I ~/.claude/skills/design-quality/scripts/chatgpt_propose.py \
  <run-dir> <run-dir>/desktop-<screen>.png <run-dir>/phone-<screen>.png
```

The script waits up to 3600 s for an answer to settle; set `CHATGPT_TIMEOUT_S`
for a longer round (a five-mockup follow-up had drawn one image at 35 minutes on
2026-12-09). The answer has ended when its turn shows "Valorar respuesta"; the
script waits for that, so never write a separate watcher for a ChatGPT chat. If
it still times out, the chat keeps going: wait for that button, then
`--collect`.

Runs from different sessions may overlap: ChatGPT serves several chats at once
(owner, 2026-11-06), and each run has its own tab. Four runs started together on
2026-10-26 each delivered one of their 2-6 screenshots, so the script fails when
the sent message holds fewer images than it was given; rerun that one.

Screens taken from a page open in Orca (production, logged in):
`orca exec --command "screenshot --full <path>"` repeated the first viewport
down the page on 2026-12-03, and `set viewport` is refused. Take viewport shots
while scrolling and stitch them; for the phone width, load the same URL in a
same-origin `<iframe>` 390 px wide fixed over the page, scroll the iframe and
crop each shot to its width. Remove the iframe afterwards.

ChatGPT restores an unsent draft into a new chat's composer. Until 2026-11-06
the script typed after it, so each run sent every earlier prompt too: a tadu run
went out with 28,260 characters of two clients' briefs ahead of its own. The
script now empties the composer and refuses to send unless it holds only the
prompt. A critique that names another project means this has regressed.

It opens a new chat, attaches each screenshot, sends the prompt, waits for the
answer, and writes `critique.md` (the answer text), `mockup-<n>.png` (every
image ChatGPT generated inline), any file it delivered as a file card under its
own name (a document gets a `reply-` prefix; all are listed in `files`) and
`chat-url.txt`. The tab stays open: corrections go as a follow-up message in
that chat, which keeps its context, rather than a new run:
`chatgpt_propose.py <run-dir> --followup <page-id> <message.md>` sends it, waits
and rewrites `critique.md` with that reply alone (copy it aside first: on
2026-10-16 a follow-up asking for one missing mockup replaced a 25K critique
with one word) and the mockups; `--collect <page-id>` only re-reads an answered
chat (the page id is in `page-id.txt` in the run directory, written as soon as
the tab opens so a killed run can still be collected).
`--followup-images <page-id> <message.md> <screenshot.png> [...]` uploads new
screenshots before the message, for the next design round in the same chat. An
image-only reply (three of five runs on 2026-10-15) takes a `--followup` asking
for the written sections. A turn that stops at a plan ending in a literal
`end_turn=false` line, with no images, is nudged with "Continúa" up to twice by
the script itself (2026-10-19). Every collect rewrites `mockup-1..N` from all
the images in the chat, in page order, so the numbers shift between rounds; a
replaced mockup whose content differs is kept as `stale-mockup-*`. The script
reads ChatGPT's Spanish UI labels (`Enviar`, `Detener`, `Quitar`,
`Imagen generada`, `ChatGPT dijo:`); when it times out, take an
`orca screenshot` of the tab and fix the selector in the script.
