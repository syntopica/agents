import assert from 'node:assert/strict'
import test from 'node:test'

void test('the Codex rules are linked into the folder CODEX_HOME names', async () => {
  // Read once, when the module loads.
  process.env['CODEX_HOME'] = '/custom/codex'
  const { IDE_RULE_TARGETS } = await import('./IDE_RULE_TARGETS')

  assert.deepEqual(
    IDE_RULE_TARGETS.find(({ ide }) => ide.id === 'codex')?.links.map(
      ({ target }) => target,
    ),
    ['/custom/codex/rules/default.rules'],
  )
})
