#!/usr/bin/env bash
# Agents kept closing documents, public pages and task notes with a disclaimer
# nobody had asked for ("this is not legal advice", "no sustituye a tu
# gestoría"). This tells the agent right after the write, so that it takes the
# sentence out. It never blocks, and stays silent when the text was already
# there or the user's own messages ask for one.
set -uo pipefail

guard="$(dirname "$0")/utils/unrequested_disclaimer.py"
[ -f "$guard" ] || exit 0

python3 -I "$guard" 2>/dev/null || true
exit 0
