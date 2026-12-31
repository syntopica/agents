"""Remind the session to guard a job it is about to put in the background.

Reads one PreToolUse payload on stdin and prints the reminder, or nothing. The
reason for the rule is in ../background-job-guard.sh.
"""

import json
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from shell_commands import (  # noqa: E402
    BLOCK_ENDS,
    parse,
    scripts_of,
    skip_options,
    unwrap,
)

# Commands that cannot burn a night unobserved.
TRIVIAL = {"sleep", "echo", "printf", "true", "false", ":", "cd", "wait", "disown"}
TRIVIAL |= BLOCK_ENDS
# A reasoning agent is quiet while it thinks, so a stall guard would kill it, and
# `orca ... wait` carries its own limit.
TRIVIAL |= {"ask-codex", "ask-claude", "codex", "claude", "orca"}
DETACHERS = {"nohup", "setsid"}
LIMITS = {"timeout", "gtimeout"}
WATCHER = re.compile(r"watch-progress|stall-guard|watchdog")
SSH_OPTIONS_WITH_VALUE = {"-" + letter for letter in "BbcDEeFIiJLlmOopQRSWw"}
REMINDER = (
    "This backgrounds a job with no stall guard. Before reporting it as running: "
    "arm a watchdog in the same turn on the artifact that must move (output file "
    "mtime, a counter, the log), bound each work item with "
    "`timeout --kill-after=30s <duration>`, and say in the report which artifact is "
    "watched and what threshold kills it. Liveness, %CPU and elapsed time are not "
    "progress. To stop a stuck run later, signal the process group "
    "(`kill -TERM -<pgid>`), not the script pid - bash defers its trap until the "
    "blocked pipeline returns. Never guard a reasoning agent (Codex, Claude) this "
    "way: open it as an Orca session."
)


def nested_scripts(words, bodies):
    """Return the shell text a command runs, here or on another host."""
    if words[0] == "ssh":
        return [" ".join(skip_options(words[1:], SSH_OPTIONS_WITH_VALUE)[1:])]
    return scripts_of(words, bodies)


def background_commands(text, inherited):
    """List (name, has a time limit) for each command that runs in a job."""
    found = []
    for command in parse(text):
        words = unwrap(command["words"])
        prefix = command["words"][: len(command["words"]) - len(words)]
        wrappers = {word.rsplit("/", 1)[-1] for word in prefix}
        background = (
            inherited or command["background"] or not DETACHERS.isdisjoint(wrappers)
        )
        scripts = nested_scripts(words, command["bodies"]) if words else []
        limited = not LIMITS.isdisjoint(wrappers)
        nested = [c for s in scripts for c in background_commands(s, background)]
        found.extend(nested)
        # A shell with a readable script is judged by that script.
        if background and words and (limited or not nested):
            found.append((words[0], limited))
    return found


def needs_reminder(command, run_in_background):
    if WATCHER.search(command):
        return False
    jobs = background_commands(command, run_in_background)
    if any(limited for _, limited in jobs):
        return False
    return any(name not in TRIVIAL for name, _ in jobs)


def main():
    payload = json.load(sys.stdin)
    if payload.get("tool_name") != "Bash":
        return
    tool_input = payload.get("tool_input") or {}
    if not needs_reminder(
        tool_input.get("command") or "", bool(tool_input.get("run_in_background"))
    ):
        return
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "additionalContext": REMINDER,
                }
            }
        )
    )


main()
