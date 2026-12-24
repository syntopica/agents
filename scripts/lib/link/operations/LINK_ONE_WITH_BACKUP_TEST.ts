import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { linkOneWithBackup } from './linkOneWithBackup'

void test('replacing a file twice keeps both versions of it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'link-backup-'))
  const source = join(dir, 'source.md')
  const target = join(dir, 'client.md')
  await writeFile(source, 'built')

  const kept: string[] = []
  for (const contents of ['first', 'second']) {
    await rm(target, { force: true })
    await writeFile(target, contents)
    const { backupPath } = await linkOneWithBackup({ source, target })
    assert.ok(backupPath)
    kept.push(backupPath)
  }

  assert.deepEqual(
    await Promise.all(kept.map(async (path) => readFile(path, 'utf8'))),
    ['first', 'second'],
  )
})
