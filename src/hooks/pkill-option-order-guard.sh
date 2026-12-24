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

guard="$(dirname "$0")/utils/pkill_option_order.py"
[ -f "$guard" ] || exit 0

python3 -I "$guard" 2>/dev/null || true
exit 0
