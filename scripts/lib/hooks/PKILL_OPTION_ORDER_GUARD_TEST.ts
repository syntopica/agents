import assert from 'node:assert/strict'
import test from 'node:test'
import { runPkillOptionOrderGuard } from './runPkillOptionOrderGuard'

/**
 * macOS reads an option placed after the pattern as one more pattern: on
 * 2026-12-17 `pkill -f "turbo run" -P 2586` signalled every process with "-P"
 * in its arguments, the local MySQL and other sessions included.
 */

void test('blocks an option after the pattern', () => {
  for (const command of [
    'pkill -f "turbo run" -P 2586 2>/dev/null',
    "pkill -f 'cat' -P $(pgrep -f x | head -1)",
    'kill 2453 2>/dev/null; sleep 3; pkill -f "turbo run" -P 2586',
    'cd /tmp && sudo pkill node -9',
    'sleep 1\npkill vitest -u me',
    'kill $(pgrep -f "next dev" -P 10)',
    'pkill -P 12 -f vitest -9',
  ]) {
    assert.match(
      String(runPkillOptionOrderGuard(command)),
      /before the pattern/,
      command,
    )
  }
})

void test('allows options before the pattern', () => {
  for (const command of [
    'pkill -P 2586 -f "turbo run"',
    'pkill -f playwright-mcp',
    'pkill -9 -f playwright-mcp 2>/dev/null',
    'pkill -TERM -P 2586',
    'pkill -KILL -f next-server',
    'pgrep -fl "next start" | head -5',
    'pgrep -f "a" && ps -o pid -p 1',
    'pkill -f -- -P',
    'pgrep -u me -x node; ls -la',
  ]) {
    assert.equal(runPkillOptionOrderGuard(command), null, command)
  }
})

void test('blocks an option after the pattern behind a wrapper', () => {
  for (const command of [
    'env pkill -f x -P 1',
    'env -u HOME LANG=C pkill -f x -P 1',
    'LANG=C pkill -f x -P 1',
    'timeout 5 pkill -f x -P 1',
    'timeout -k 5s 10 pkill -f x -P 1',
    'sudo -u root pkill -f x -P 1',
    'sudo -nu root /usr/bin/pkill -f x -P 1',
    'nohup nice -n 5 pkill -f x -P 1 &',
    'echo 1 | xargs -I{} pkill -f x -P {}',
    'if pgrep -f x -P 1; then echo up; fi',
    'time -p pkill -f x -P 1',
    'function stop { pkill -f x -P 1; }',
    '2>/dev/null pkill -f x -P 1',
  ]) {
    assert.match(
      String(runPkillOptionOrderGuard(command)),
      /before the pattern/,
      command,
    )
  }
})

void test('blocks an option after the pattern in text a shell runs', () => {
  for (const command of [
    "bash -c 'pkill -f x -P 1'",
    'sudo bash -lc "sleep 1; pkill -f x -P 1"',
    "sh -o pipefail -c 'pkill -f x -P 1'",
    "eval 'pkill -f x -P 1'",
    'bash <<EOF\npkill -f x -P 1\nEOF',
    'sudo -s <<EOF\npkill -f x -P 1\nEOF',
    "cat <<'EOF' | bash\npkill -f x -P 1\nEOF",
    'cat <<EOF\n"$(pkill -f x -P 1)"\nEOF',
    'pids="$(pgrep -f x -P 1)"',
    'echo `pgrep -f x -P 1`',
  ]) {
    assert.match(
      String(runPkillOptionOrderGuard(command)),
      /before the pattern/,
      command,
    )
  }
})

void test('reads on after a comment, a heredoc or a shift', () => {
  for (const command of [
    "# don't match too much\npkill -f x -P 1",
    "cat > notes.md <<'EOF'\nit's text\nEOF\npkill -f x -P 1",
    "git commit -m \"$(cat <<'EOF'\nfix: don't stop\nEOF\n)\" && pkill -f x -P 1",
    'echo $((1 << 2))\npkill -f x -P 1',
    'pkill -f x 2>&1 -P 1',
  ]) {
    assert.match(
      String(runPkillOptionOrderGuard(command)),
      /before the pattern/,
      command,
    )
  }
})

void test('allows a trailing comment and a heredoc that only writes text', () => {
  for (const command of [
    'pkill -f name # never add -9',
    "cat > notes.md <<'EOF'\npkill -f x -P 1\nEOF",
    'cat >> notes.md <<-EOF\n\tpkill -f x -P 1\n\tEOF\nls -la',
    'git commit -m "$(cat <<\'EOF\'\nfix: deny pkill -f x -P 1\nEOF\n)"',
    "cat <<'EOF' | tee notes.md\n$(pkill -f x -P 1)\nEOF",
    "bash -c 'pkill -P 1 -f x'",
    'sudo -u root pkill -P 1 -f x',
    'command -v pkill -a',
    'echo 1 | xargs pkill -P',
  ]) {
    assert.equal(runPkillOptionOrderGuard(command), null, command)
  }
})

void test('stays silent when pkill is only text', () => {
  for (const command of [
    'grep -n "pkill -f x -P 1" notes.md',
    'echo pkill -f x -P 1',
    'man pkill | grep -- -P',
  ]) {
    assert.equal(runPkillOptionOrderGuard(command), null, command)
  }
})

void test('ignores tools other than Bash', () => {
  assert.equal(runPkillOptionOrderGuard('pkill -f x -P 1', 'Read'), null)
})
