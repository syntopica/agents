import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { formatCodexStateReport } from './formatters/formatCodexStateReport'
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

void test('a corrupt database in sqlite/ is reported by its folder', async () => {
  const codexDir = await mkdtemp(join(tmpdir(), 'codex-databases-'))
  await mkdir(join(codexDir, 'sqlite'))
  await writeFile(join(codexDir, 'sqlite', 'state_5.sqlite'), 'not sqlite')

  const report = await inspectCodexState(codexDir)

  assert.equal(isCodexStateHealthy(report), false)
  assert.match(
    formatCodexStateReport(report),
    /sqlite\/state_5\.sqlite: corrupt/,
  )
})

void test('a corrupt copy in a backup is named, not checked, and not a fault', async () => {
  const codexDir = await mkdtemp(join(tmpdir(), 'codex-databases-'))
  await mkdir(join(codexDir, 'backups', 'old'), { recursive: true })
  await writeFile(join(codexDir, 'backups', 'old', 'logs_2.sqlite'), 'broken')

  const report = await inspectCodexState(codexDir)

  assert.equal(isCodexStateHealthy(report), true)
  assert.match(
    formatCodexStateReport(report),
    /backups\/old\/logs_2\.sqlite: unchecked \(.*not checked\)/,
  )
})
