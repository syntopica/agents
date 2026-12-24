import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { inspectCodexState } from './inspectCodexState'
import { isCodexStateHealthy } from './isCodexStateHealthy'

void test('a corrupt database the list of names does not have is still reported', async () => {
  const codexDir = await mkdtemp(join(tmpdir(), 'codex-databases-'))
  const added = join(codexDir, 'queue_1.sqlite')
  await writeFile(added, 'this is not sqlite')

  const report = await inspectCodexState(codexDir)

  assert.equal(report.databases.length, 5)
  assert.equal(
    report.databases.find(({ path }) => path === added)?.status,
    'corrupt',
  )
  assert.equal(isCodexStateHealthy(report), false)
})
