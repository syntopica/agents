import assert from 'node:assert/strict'
import test from 'node:test'
import { createProbeExecutable } from '../platform-health/fixtures/createProbeExecutable'
import { runClaudeMcpList } from './runClaudeMcpList'
import { runCodexMcpList } from './runCodexMcpList'

void test('a non-zero Codex list process rejects without exposing stderr', async () => {
  const codex = await createProbeExecutable('echo secret-value >&2; exit 1')
  await assert.rejects(runCodexMcpList(codex), {
    message: 'Codex MCP list failed',
  })
})

void test('a warning on stderr stays out of the Codex listing', async () => {
  const codex = await createProbeExecutable("echo warning >&2; printf '[]'")
  assert.equal(await runCodexMcpList(codex), '[]')
})

void test('a list command that hangs is given up instead of holding the doctor', async () => {
  const hanging = await createProbeExecutable('sleep 20')
  await assert.rejects(runCodexMcpList(hanging, 200), /Codex MCP list failed/)
  await assert.rejects(
    runClaudeMcpList('claude-personal', '/test-home', hanging, 200),
    /Claude MCP list timed out/,
  )
})
