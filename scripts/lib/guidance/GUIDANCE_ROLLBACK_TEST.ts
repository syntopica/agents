import assert from 'node:assert/strict'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { applyGuidanceResult } from './applyGuidanceResult'
import { createGuidanceProposalFixture } from './fixtures/createGuidanceProposalFixture'
import { guidanceRollback } from './guidanceRollback'
import { listGuidanceRuns } from './listGuidanceRuns'

void test('rollback keeps a copy of later edits and can put them back', async (t) => {
  const { root, options, result } = await createGuidanceProposalFixture()
  t.after(() => rm(root, { recursive: true, force: true }))
  const live = join(options.home, '.claude', 'CLAUDE.md')
  await applyGuidanceResult({ ...options, runId: 'run-1', result })
  await writeFile(live, 'Edited by hand after the sync.\n')

  const report = await guidanceRollback(options)

  assert.equal(report.ok, true)
  assert.equal(await readFile(live, 'utf8'), 'Original Claude instructions.\n')
  const saved = /--run (\S+)$/u.exec(report.warnings.join('\n'))?.[1]
  assert.ok(saved, 'the report names the saved copy')

  // Another rollback without a run still goes to the last finished sync.
  assert.equal((await guidanceRollback(options)).runId, 'run-1')

  const undone = await guidanceRollback({ ...options, runId: saved })
  assert.equal(undone.ok, true)
  assert.equal(await readFile(live, 'utf8'), 'Edited by hand after the sync.\n')
})

void test('rollback waits for no one: a running sync makes it stop before it writes', async (t) => {
  const { root, options, result } = await createGuidanceProposalFixture()
  t.after(() => rm(root, { recursive: true, force: true }))
  await applyGuidanceResult({ ...options, runId: 'run-1', result })
  const lock = join(options.stateDir, 'lock')
  const owner = `${JSON.stringify({ pid: process.pid, runId: 'sync' })}\n`
  await writeFile(lock, owner)

  const report = await guidanceRollback(options)

  assert.equal(report.ok, false)
  assert.match(report.errors.join('\n'), /already active/u)
  assert.equal(await readFile(lock, 'utf8'), owner)
  assert.equal(
    await readFile(join(options.home, '.claude', 'CLAUDE.md'), 'utf8'),
    result.claudeDocument,
  )
  assert.deepEqual(
    await listGuidanceRuns(join(options.stateDir, 'runs'), 'manifest.json'),
    ['run-1'],
  )
})

void test('rollback restores a run that died half way when it is named', async (t) => {
  const { root, options, result } = await createGuidanceProposalFixture()
  t.after(() => rm(root, { recursive: true, force: true }))
  await applyGuidanceResult({ ...options, runId: 'run-1', result })
  await rm(join(options.stateDir, 'runs', 'run-1', 'complete'), { force: true })

  assert.equal((await guidanceRollback(options)).ok, false)
  const report = await guidanceRollback({ ...options, runId: 'run-1' })

  assert.deepEqual(report.errors, [])
  assert.equal(
    await readFile(join(options.canonicalDir, 'shared.md'), 'utf8'),
    'Original canonical text.\n',
  )
})
