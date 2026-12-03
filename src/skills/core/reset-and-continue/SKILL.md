---
name: reset-and-continue
description:
  Generates a handoff and starts a fresh Claude Code session on the same task,
  like /clear plus a pasted prompt. Trigger when the user runs
  /reset-and-continue, or asks to clear the context and keep working in a new
  session. Do not use for a handoff to a different agent or worktree (that is
  handoff or orca-cli), or for finished work that needs no continuation.
disable-model-invocation: true
argument-hint: [optional-focus-note]
allowed-tools: Read, Grep, Glob, Bash, Write
---

Claude Code cannot run `/clear` or `/compact` from a skill, so this opens a new
session beside the current one instead of clearing it.

## Steps

1. **Handoff.** Write `<repo root>/.claude/handoff.md` (the current directory
   when it is not a repository), following every section of the `handoff`
   skill's checklist. The new session has none of this conversation, so the file
   must stand alone. Put this focus note from the user, if not empty, first
   among the next steps: $ARGUMENTS
2. **Keep it out of Git.** If `git check-ignore -q .claude/handoff.md` fails,
   append `.claude/handoff.md` to `.git/info/exclude`. Never commit the file.
3. **Same account and flags.** In a Bash call, `$PPID` is this session's
   `claude` process: read its argv with `ps -o command= -p $PPID`. Build the
   launch command from that argv, prefixed with `CLAUDE_CONFIG_DIR="<value>"`
   when `CLAUDE_CONFIG_DIR` is set, so the new session uses the same account,
   quota and permission mode. Keep only `claude` and its flags: drop the
   previous prompt (the trailing positional argument) and any `--plugin-dir`
   pair pointing into Orca's `Application Support` folder, which Orca adds again
   itself and whose path holds a space that `ps` prints unquoted. Append this
   prompt as the last argument:

   ```text
   "Read <absolute path>/.claude/handoff.md and continue the task from its first next step."
   ```

4. **Launch.** When `ORCA_TERMINAL_HANDLE` is set, run
   `orca terminal create --worktree active --title "continue" --focus --command '<launch command>' --json`
   and confirm the result has `ok: true`. Orca types the command into a login
   shell, so the quoting must survive one level of shell parsing.
5. **Report.** Give the handoff path and the new terminal handle, and tell the
   user to close this tab. Do not close it yourself and do no further work in
   this session.

Outside Orca, or when the launch fails with its error quoted, skip step 4 and
print the prompt from step 3 in a fenced block for the user to paste after
`/clear`.
