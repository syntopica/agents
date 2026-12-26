import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { inspectRuleCapability } from './inspectRuleCapability'

void test('accepts the default Codex rules under the name Orca gives them', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'rule-capability-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const rules = join(dir, 'default.rules')
  const other = join(dir, 'other.rules')

  assert.equal((await inspectRuleCapability([rules])).status, 'failed')

  await writeFile(join(dir, '_orca-global-default.rules'), '')
  assert.equal((await inspectRuleCapability([rules])).status, 'healthy')
  assert.deepEqual((await inspectRuleCapability([other])).findings, [other])
})
