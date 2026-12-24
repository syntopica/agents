import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { restoreGuidanceSnapshot } from './restoreGuidanceSnapshot'

void test('a snapshot with one invalid entry changes no file', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'guidance-restore-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const first = join(root, 'first.md')
  await writeFile(first, 'Kept.\n')
  await writeFile(
    join(root, 'manifest.json'),
    JSON.stringify({
      version: 1,
      entries: [
        { key: 'first', target: first, storage: '0', existed: false },
        { key: 'other', target: '/elsewhere', storage: '1', existed: false },
      ],
    }),
  )

  await assert.rejects(restoreGuidanceSnapshot(root, { first }), /invalid/u)
  assert.equal(await readFile(first, 'utf8'), 'Kept.\n')
})
