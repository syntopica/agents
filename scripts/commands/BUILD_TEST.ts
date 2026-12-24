import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ROOT } from '../constants/ROOT'
import { buildDist } from './buildDist'

void test('a build whose rules step fails leaves the previous dist', async () => {
  // No src/rules here, so the first real compile step exits 1.
  const root = await mkdtemp(join(tmpdir(), 'build-fails-'))
  await mkdir(join(root, 'dist'))
  await writeFile(join(root, 'dist', 'rule.md'), 'installed')

  const { status, stderr } = spawnSync(
    process.execPath,
    [
      '--import',
      import.meta.resolve('tsx'),
      join(ROOT, 'scripts', 'bin', 'run-build.ts'),
    ],
    { cwd: root, encoding: 'utf8' },
  )

  assert.equal(status, 1)
  assert.match(stderr, /run-compile-rules\.ts failed/u)
  assert.equal(
    await readFile(join(root, 'dist', 'rule.md'), 'utf8'),
    'installed',
  )
  assert.deepEqual(await readdir(join(root, 'node_modules', '.cache')), [])
})

void test('a good build replaces dist and drops what is no longer built', async () => {
  const root = await mkdtemp(join(tmpdir(), 'build-passes-'))
  const dist = join(root, 'dist')
  await mkdir(dist)
  await writeFile(join(dist, 'removed.md'), 'old')

  await buildDist(dist, (staging) => {
    writeFileSync(join(staging, 'rule.md'), 'new')
  })

  assert.deepEqual(await readdir(dist), ['rule.md'])
  assert.deepEqual(await readdir(join(root, 'node_modules', '.cache')), [])
})
