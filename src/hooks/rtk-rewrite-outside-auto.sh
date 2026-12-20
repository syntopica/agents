#!/usr/bin/env bash
# Runs `rtk hook claude`, which rewrites Bash commands to their rtk form
# (`cat x` to `rtk read x`), everywhere except in auto permission mode. Auto
# mode's classifier judges the call as the model wrote it, and a hook that
# changes the input afterwards voids that verdict: the call is refused with
# "no verdict ... a hook changed this call's input" and the model has to issue
# it again in a response of its own. Measured 2026-12-20 on Orca bot chats:
# 2-26 such retries per session, 4-17% of their tokens.
#
# The hook command comes as arguments (settings.json runs this script with
# `rtk hook claude`), so the literal stays in settings, where `rtk` looks for it
# before warning on every call that no hook is installed.
set -uo pipefail

[ $# -gt 0 ] || set -- rtk hook claude

input=$(cat 2>/dev/null || true)
[ -n "$input" ] || exit 0
command -v "$1" >/dev/null 2>&1 || exit 0

mode=$(printf '%s' "$input" | python3 -I -c '
import json, sys
try:
    print(json.load(sys.stdin).get("permission_mode") or "")
except Exception:
    print("")
')
[ "$mode" = auto ] && exit 0

printf '%s' "$input" | exec "$@"
