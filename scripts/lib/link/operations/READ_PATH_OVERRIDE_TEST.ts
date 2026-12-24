import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveSecondaryProfileDir } from '../../machine/instance/resolveSecondaryProfileDir'
import { readPathOverride } from './readPathOverride'

void test('an empty or blank directory variable counts as unset', () => {
  for (const value of ['', '  ', undefined]) {
    assert.equal(
      readPathOverride({ CODEX_HOME: value }, 'CODEX_HOME'),
      undefined,
    )
    assert.equal(
      resolveSecondaryProfileDir({ CLAUDE_SECONDARY_CONFIG_DIR: value }),
      '.claude-secondary',
    )
  }
  assert.equal(readPathOverride({ CODEX_HOME: ' /x ' }, 'CODEX_HOME'), '/x')
})
