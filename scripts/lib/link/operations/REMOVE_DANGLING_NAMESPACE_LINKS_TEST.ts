import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { removeDanglingNamespaceLinks } from './removeDanglingNamespaceLinks'

void test('a link into a pruned namespace entry is removed, every other entry stays', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dangling-links-'))
  const canonical = path.join(root, 'canonical')
  const curated = path.join(root, 'curated')
  await fs.mkdir(path.join(canonical, 'core', 'kept'), { recursive: true })
  await fs.mkdir(path.join(curated, 'own-dir'), { recursive: true })
  await fs.symlink(
    path.join(canonical, 'core', 'kept'),
    path.join(curated, 'kept'),
  )
  await fs.symlink(
    path.join(canonical, 'core', 'retired'),
    path.join(curated, 'retired'),
  )
  await fs.symlink(
    path.join(root, 'elsewhere', 'gone'),
    path.join(curated, 'foreign-broken'),
  )

  const removed = await removeDanglingNamespaceLinks(curated, canonical)

  assert.deepEqual(removed, ['retired'])
  assert.deepEqual(
    (await fs.readdir(curated)).sort((a, b) => a.localeCompare(b)),
    ['foreign-broken', 'kept', 'own-dir'],
  )
  await fs.rm(root, { recursive: true, force: true })
})
