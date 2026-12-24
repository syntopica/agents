#!/usr/bin/env bash
# Background jobs get launched without a stall guard, and the rule saying to arm
# one is easy to read past. This fires at the moment it matters: the Bash call
# that puts a job in the background.
#
# It never blocks. It adds one line of context asking for the guard and for the
# progress artifact to be named, because the failure being prevented is a job
# that stays alive, busy and stalled until somebody happens to look - twice in
# this estate for 19 h and for 1h47m.
#
# Silent when nothing is backgrounded, when the job already carries a guard (run
# by `timeout`, or a watcher script), or when all of its commands are short-lived
# ones that cannot stall for hours.
set -uo pipefail

guard="$(dirname "$0")/utils/background_job_guard.py"
[ -f "$guard" ] || exit 0

python3 -I "$guard" 2>/dev/null || true
exit 0
