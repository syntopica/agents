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
