"""Deny a pkill or pgrep call with an option after its pattern.

Reads one PreToolUse payload on stdin and prints the denial, or nothing. The
reason for the rule is in ../pkill-option-order-guard.sh.
"""

import json
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from shell_commands import parse, scripts_of, unwrap  # noqa: E402

TAKES_A_VALUE = set("FGPUdgtu")


def misplaced(args):
    """Return the first option after the pattern, or None."""
    i = 0
    while i < len(args) and args[i].startswith("-") and len(args[i]) > 1:
        option = args[i]
        if option == "--":
            return None
        # `-P 1` and `-fP 1` take the next word; `-P1` carries its value and an
        # all-capitals word such as `-HUP` is a signal.
        takes_next = (
            option[-1] in TAKES_A_VALUE
            and not any(c in TAKES_A_VALUE for c in option[1:-1])
            and not option[1:].isupper()
        )
        i += 2 if takes_next or option in {"-F", "-G", "-P", "-U"} else 1
    return next((a for a in args[i + 1 :] if a.startswith("-") and len(a) > 1), None)


def find_misplaced_option(text):
    """Return the first misplaced option of any pkill or pgrep in the text."""
    for command in parse(text):
        words = unwrap(command["words"])
        if not words and "sudo" in command["words"]:
            words = ["sh"]  # `sudo -s` starts a shell
        if not words:
            continue
        if words[0] in {"pkill", "pgrep"}:
            option = misplaced(words[1:])
            if option is not None:
                return option
        for script in scripts_of(words, command["bodies"]):
            option = find_misplaced_option(script)
            if option is not None:
                return option
    return None


def main():
    payload = json.load(sys.stdin)
    if payload.get("tool_name") != "Bash":
        return
    command = (payload.get("tool_input") or {}).get("command") or ""
    if "pkill" not in command and "pgrep" not in command:
        return
    option = find_misplaced_option(command)
    if option is None:
        return
    reason = (
        f"`{option}` comes after the pattern. On macOS pkill and pgrep read it as one "
        "more pattern, so this would match every process with that text in its "
        "arguments, databases and other sessions included. Put every option before "
        "the pattern (`pkill -P <ppid> -f <pattern>`), or better, resolve the exact "
        "pid, check it is not empty, and `kill` that pid."
    )
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": reason,
                }
            }
        )
    )


main()
