#!/usr/bin/env bash
# macOS pkill and pgrep stop reading options at the first pattern. Whatever
# follows it, options included, is one more pattern, so `pkill -f "turbo run"
# -P 2586` signals every process whose arguments contain "-P". On 2026-12-17
# that stopped the local MySQL ("MacBook-Pro" in its arguments) and the Bash
# tool calls of other sessions (they end in `pwd -P`); on 2026-11-17 the same
# mistake killed apps and agents.
#
# It blocks only that shape: a pkill or pgrep with a dash argument after its
# pattern. A deliberate dash pattern still works after `--`.
set -uo pipefail

input=$(cat 2>/dev/null || true)
[ -n "$input" ] || exit 0

printf '%s' "$input" | python3 -I -c '
import json, shlex, sys

try:
    payload = json.load(sys.stdin)
except Exception:
    sys.exit(0)

if payload.get("tool_name") != "Bash":
    sys.exit(0)

command = (payload.get("tool_input") or {}).get("command") or ""
if "pkill" not in command and "pgrep" not in command:
    sys.exit(0)

lexer = shlex.shlex(command.replace("\\\n", " "), posix=True, punctuation_chars=";&|()\n`")
lexer.whitespace = " \t\r"
lexer.whitespace_split = True
lexer.commenters = ""
try:
    tokens = list(lexer)
except ValueError:
    sys.exit(0)

SEPARATORS = set(";&|()\n`")
BEFORE_A_COMMAND = {"sudo", "then", "do", "else", "if", "while", "until", "!", "{", "exec", "command"}
TAKES_A_VALUE = set("FGPUdgtu")

def misplaced(args):
    i = 0
    while i < len(args) and args[i].startswith("-") and len(args[i]) > 1:
        if args[i] == "--":
            return None
        # `-P 1` and `-fP 1` take the next word; `-P1` carries its value and an
        # all-capitals word such as `-HUP` is a signal.
        if args[i][-1] in TAKES_A_VALUE and not any(c in TAKES_A_VALUE for c in args[i][1:-1]) and not args[i][1:].isupper() or args[i] in {"-F", "-G", "-P", "-U"}:
            i += 1
        i += 1
    return next((a for a in args[i + 1:] if a.startswith("-") and len(a) > 1), None)

for i, token in enumerate(tokens):
    if token.rsplit("/", 1)[-1] not in {"pkill", "pgrep"}:
        continue
    previous = tokens[i - 1] if i else ";"
    if not (set(previous) <= SEPARATORS or previous in BEFORE_A_COMMAND or previous.endswith("$")):
        continue
    end = next((j for j in range(i + 1, len(tokens)) if set(tokens[j]) <= SEPARATORS and tokens[j]), len(tokens))
    option = misplaced(tokens[i + 1:end])
    if option is None:
        continue
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": (
                f"`{option}` comes after the pattern. On macOS pkill and pgrep read it as one "
                "more pattern, so this would match every process with that text in its "
                "arguments, databases and other sessions included. Put every option before "
                "the pattern (`pkill -P <ppid> -f <pattern>`), or better, resolve the exact "
                "pid, check it is not empty, and `kill` that pid."
            ),
        }
    }))
    break
' 2>/dev/null || exit 0
exit 0
