import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { copyDirRecursive } from './copyDirRecursive'

void test('files a tool left beside the sources are not copied', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'copy-dir-'))
  t.after(() => rm(root, { recursive: true }))
  const source = join(root, 'source')
  await mkdir(join(source, 'scripts', '__pycache__'), { recursive: true })
  for (const file of [
    'SKILL.md',
    '.DS_Store',
    'scripts/run.py',
    'scripts/run.pyc',
    'scripts/__pycache__/run.cpython-313.pyc',
  ])
    await writeFile(join(source, file), file)

  await copyDirRecursive(source, join(root, 'target'))

  assert.deepEqual(
    (await readdir(join(root, 'target'), { recursive: true })).sort((a, b) =>
      a.localeCompare(b),
    ),
    ['scripts', 'scripts/run.py', 'SKILL.md'],
  )
})
