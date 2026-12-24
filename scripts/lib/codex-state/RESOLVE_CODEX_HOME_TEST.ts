import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveTargetPaths } from '../machine/cli/resolveTargetPaths'
import { resolveCapabilityInspectionPaths } from '../platform-health/resolveCapabilityInspectionPaths'

void test('machine and doctor targets follow CODEX_HOME', () => {
  const env = { CODEX_HOME: '/custom/codex' }
  const config = '/custom/codex/config.toml'

  assert.equal(resolveTargetPaths('/home/u', env).codex, config)
  assert.equal(
    resolveTargetPaths('/home/u', { CODEX_HOME: '' }).codex,
    '/home/u/.codex/config.toml',
  )
  assert.equal(
    resolveCapabilityInspectionPaths('codex', '/home/u', env).mcpConfigPath,
    config,
  )
})
