#!/usr/bin/env bash
# Stop verification gate. When source files were edited this session and the
# project defines a `check` target, run it before letting the turn end. Blocks
# "done" until it passes.
#
# Opt-in is the design, not a limitation: a repo opts in by defining `check` in
# package.json, composer.json, a justfile or a Makefile. The gate never invents a
# command, so it cannot run an arbitrary build on Stop. `cargo check` and bare
# `pytest` were considered and rejected for that reason.
#
# Silent when: nothing was edited, no `check` target exists, the check passes, or
# it times out. It only ever speaks to block a false "done".
set -uo pipefail

input=$(cat 2>/dev/null || true)
get() { printf '%s' "$input" | python3 -I -c "
import json, sys
try:
    print(json.load(sys.stdin).get('$1', ''))
except Exception:
    print('')
" 2>/dev/null; }

# Prevent loops: when we already blocked once, Claude Code sets this flag.
[ "$(get stop_hook_active)" = "True" ] && exit 0

cwd=$(get cwd); [ -z "$cwd" ] && cwd="$PWD"
transcript=$(get transcript_path)

[ -n "$transcript" ] && [ -f "$transcript" ] || exit 0

# Only the transcript written since the last silent decision counts. Scanning
# the whole file re-ran the check on every Stop after a session's first edit,
# even on turns that edited nothing (measured 2026-12-10: 614 minutes of Stop
# waits in 7 days). A block leaves the offset alone, so the next Stop re-checks.
state_dir="${XDG_CACHE_HOME:-$HOME/.cache}/stop-verification-gate"
mkdir -p "$state_dir" 2>/dev/null
offset_file="$state_dir/$(printf '%s' "$transcript" | shasum | cut -c1-16).offset"
size=$(wc -c < "$transcript" | tr -d ' ')
offset=$(cat "$offset_file" 2>/dev/null || echo 0)
case "$offset" in ''|*[!0-9]*) offset=0 ;; esac
[ "$offset" -le "$size" ] || offset=0   # transcript replaced or truncated
remember() { printf '%s\n' "$size" > "$offset_file" 2>/dev/null; exit 0; }

grep -Eq '"(name|tool_name)"[[:space:]]*:[[:space:]]*"(Edit|Write|MultiEdit|apply_patch)"' \
  < <(tail -c +"$((offset + 1))" "$transcript") || remember

cd "$cwd" 2>/dev/null || exit 0

# A check that outlives the timeout passes silently anyway, so waiting for it
# again on every Stop bought nothing: intelifactu's took the full 180 s on 123
# Stops in one week. Skip such a repo for a day, then try again.
# Hashed without a trailing newline, like the offset file, so the name can be
# computed by hand: printf '%s' "$(cd <repo> && pwd -P)" | shasum | cut -c1-16
slow_file="$state_dir/$(printf '%s' "$(pwd -P)" | shasum | cut -c1-16).slow"
[ -n "$(find "$slow_file" -mmin -1440 2>/dev/null)" ] && remember

# Opt-in stays the rule: a repo opts in by defining a `check` target in whatever
# build system it uses. Node-only detection left PHP, Make and just repos silent,
# which is where "you said it was done" corrections clustered.
cmd=""
if [ -f package.json ] && python3 -I -c "
import json, sys
try:
    s = json.load(open('package.json')).get('scripts', {})
except Exception:
    sys.exit(1)
sys.exit(0 if 'check' in s else 1)
" 2>/dev/null; then
  if [ -f pnpm-lock.yaml ]; then pm="pnpm"
  elif [ -f bun.lockb ] || [ -f bun.lock ]; then pm="bun"
  elif [ -f yarn.lock ]; then pm="yarn"
  else pm="npm"; fi
  cmd="$pm run check"
elif [ -f composer.json ] && python3 -I -c "
import json, sys
try:
    s = json.load(open('composer.json')).get('scripts', {})
except Exception:
    sys.exit(1)
sys.exit(0 if 'check' in s else 1)
" 2>/dev/null; then
  cmd="composer run check"
elif [ -f justfile ] || [ -f Justfile ]; then
  grep -qE '^\s+check(\s|$)' < <(just --list 2>/dev/null) && cmd="just check"
elif [ -f Makefile ] || [ -f makefile ]; then
  grep -qE '^check:' Makefile makefile 2>/dev/null && cmd="make check"
fi

[ -n "$cmd" ] || remember

# Older macOS ships no timeout, and Homebrew's coreutils may name it gtimeout.
# Without either there is no bounded run, so there is no verdict.
timeout_bin=$(command -v timeout || command -v gtimeout) || remember

out=$("$timeout_bin" 180 $cmd 2>&1); code=$?
[ "$code" -eq 124 ] && { : > "$slow_file"; remember; }   # timed out — do not block
[ "$code" -eq 0 ] && remember     # passed

printf '%s' "$out" | tail -30 | python3 -I -c "
import json, sys
tail = sys.stdin.read()
print(json.dumps({
    'decision': 'block',
    'reason': 'Verification gate FAILED: \`' + '''$cmd''' + '\` returned non-zero. Fix these before finishing (do not claim done):\n\n' + tail
}))
" 2>/dev/null || exit 0
exit 0
