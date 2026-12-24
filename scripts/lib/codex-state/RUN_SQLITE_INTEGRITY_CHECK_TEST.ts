import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createSqliteDatabase } from './fixtures/createSqliteDatabase'
import { lockSqliteDatabase } from './fixtures/lockSqliteDatabase'
import { readIntegrityOutput } from './readIntegrityOutput'
import { runSqliteIntegrityCheck } from './runSqliteIntegrityCheck'

void test('a valid SQLite database passes integrity inspection', async () => {
  const root = await mkdtemp(join(tmpdir(), 'codex-sqlite-ok-'))
  const path = join(root, 'state.sqlite')
  await createSqliteDatabase(path)

  const result = await runSqliteIntegrityCheck(path)

  assert.equal(result.status, 'ok')
  assert.equal(result.summary, 'integrity check passed')
})

void test('a plain-text database is reported as corrupt', async () => {
  const root = await mkdtemp(join(tmpdir(), 'codex-sqlite-corrupt-'))
  const path = join(root, 'memories.sqlite')
  await writeFile(path, 'this is not sqlite')

  const result = await runSqliteIntegrityCheck(path)

  assert.equal(result.status, 'corrupt')
})

void test('a missing optional database is reported without being created', async () => {
  const root = await mkdtemp(join(tmpdir(), 'codex-sqlite-missing-'))
  const path = join(root, 'optional.sqlite')

  const result = await runSqliteIntegrityCheck(path)

  assert.equal(result.status, 'missing')
})

void test('a database another process holds is locked, not corrupt', async () => {
  const root = await mkdtemp(join(tmpdir(), 'codex-sqlite-locked-'))
  const path = join(root, 'memories.sqlite')
  await createSqliteDatabase(path)
  const release = await lockSqliteDatabase(path)

  const held = await runSqliteIntegrityCheck(path)
  await release()

  assert.equal(held.status, 'locked')
  assert.equal((await runSqliteIntegrityCheck(path)).status, 'ok')
})

void test('a check that could not finish says nothing about the contents', () => {
  assert.equal(
    readIntegrityOutput(1, 'disk I/O error (10)').status,
    'unreadable',
  )
  assert.equal(readIntegrityOutput(null, '').status, 'unreadable')
  assert.equal(
    readIntegrityOutput(1, 'database disk image is malformed (11)').status,
    'corrupt',
  )
  assert.equal(
    readIntegrityOutput(0, 'row 1 missing from index').status,
    'corrupt',
  )
})
