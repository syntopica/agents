import assert from 'node:assert/strict'
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createRunId } from './createRunId'
import { createSnapshot } from './createSnapshot'
import { listRuns } from './listRuns'
import { pruneRuns } from './pruneRuns'
import { resolveLinkedFiles } from './resolveLinkedFiles'
import { restoreSnapshot } from './restoreSnapshot'

void test('a run id is sortable and carries a suffix', () => {
  const id = createRunId(new Date('2026-08-17T22:04:05.000Z'), () => 0.5)
  assert.match(id, /^2026-08-17T22-04-05-[a-z0-9]+$/)
})

void test('a snapshot restores the original bytes', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-'))
  const target = join(work, 'config.json')
  await writeFile(target, '{"before":true}')

  const runDir = join(work, 'runs', 'r1')
  await createSnapshot({ runDir, files: [target] })

  await writeFile(target, '{"after":true}')
  const restored = await restoreSnapshot({ runDir })

  assert.deepEqual(restored, [target])
  assert.equal(await readFile(target, 'utf8'), '{"before":true}')
})

void test('a file that did not exist is recorded and removed on restore', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-'))
  const target = join(work, 'created-later.json')
  const runDir = join(work, 'runs', 'r1')

  await createSnapshot({ runDir, files: [target] })
  await writeFile(target, '{}')
  await restoreSnapshot({ runDir })

  await assert.rejects(readFile(target, 'utf8'))
})

void test('a snapshot restores directories and symbolic links', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-tree-'))
  const source = join(work, 'source')
  const directory = join(work, 'directory')
  const link = join(work, 'link')
  await mkdir(source)
  await mkdir(directory)
  await writeFile(join(directory, 'before.txt'), 'before')
  await symlink(source, link)

  const runDir = join(work, 'runs', 'r1')
  await createSnapshot({ runDir, files: [directory, link] })
  await writeFile(join(directory, 'after.txt'), 'after')
  await rm(link)
  await writeFile(link, 'replacement')
  await restoreSnapshot({ runDir })

  assert.equal(await readFile(join(directory, 'before.txt'), 'utf8'), 'before')
  await assert.rejects(readFile(join(directory, 'after.txt'), 'utf8'))
  assert.equal((await lstat(link)).isSymbolicLink(), true)
  assert.equal(await readlink(link), source)
})

void test('an interrupted run has no complete marker', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-runs-'))
  await mkdir(join(work, '2026-08-17T22-04-05-abc'), { recursive: true })

  assert.deepEqual(await listRuns(work), [
    { runId: '2026-08-17T22-04-05-abc', complete: false },
  ])
})

void test('a finished run is marked complete', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-runs-'))
  const runDir = join(work, '2026-08-17T22-04-05-abc')
  await mkdir(runDir, { recursive: true })
  await writeFile(join(runDir, 'complete'), '')

  assert.deepEqual(await listRuns(work), [
    { runId: '2026-08-17T22-04-05-abc', complete: true },
  ])
})

void test('listing a missing runs directory returns nothing', async () => {
  assert.deepEqual(await listRuns('/nonexistent/runs'), [])
})

void test('private modes survive the copy, the run directory and the restore', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-mode-'))
  const secret = join(work, 'secret.json')
  const shared = join(work, 'shared.json')
  await writeFile(secret, '{}')
  await chmod(secret, 0o600)
  await writeFile(shared, '{}')
  await chmod(shared, 0o664)
  const runsDir = join(work, 'runs')
  await mkdir(runsDir, { mode: 0o755 })
  const runDir = join(runsDir, 'r1')

  await createSnapshot({ runDir, files: [secret, shared] })
  const modeOf = async (path: string) => (await stat(path)).mode & 0o777
  assert.equal(await modeOf(runsDir), 0o700)
  assert.equal(await modeOf(runDir), 0o700)
  for (const name of await readdir(join(runDir, 'files'))) {
    assert.equal(await modeOf(join(runDir, 'files', name)), 0o600)
  }

  await rm(secret)
  await chmod(shared, 0o600)
  await restoreSnapshot({ runDir })
  assert.equal(await modeOf(secret), 0o600)
  assert.equal(await modeOf(shared), 0o664)
})

void test('a path the snapshot cannot copy stops it and is not called absent', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-unreadable-'))
  await writeFile(join(work, 'file'), 'kept')
  const runDir = join(work, 'runs', 'r1')

  await assert.rejects(
    createSnapshot({ runDir, files: [join(work, 'file', 'below')] }),
    { code: 'ENOTDIR' },
  )
  await assert.rejects(
    createSnapshot({ runDir, files: ['/dev/null'] }),
    /\/dev\/null is not a file, a directory or a link/u,
  )
  await assert.rejects(readFile(join(runDir, 'manifest.json')))
})

void test('a restore with a lost copy touches nothing', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-lost-'))
  const first = join(work, 'first')
  const second = join(work, 'second')
  await writeFile(first, 'before')
  await writeFile(second, 'before')
  const runDir = join(work, 'runs', 'r1')
  await createSnapshot({ runDir, files: [first, second] })
  await writeFile(first, 'after')
  await writeFile(second, 'after')
  const copies = await readdir(join(runDir, 'files'))
  const lost = copies.find((name) => name.startsWith('1-')) ?? ''
  await rm(join(runDir, 'files', lost))

  await assert.rejects(restoreSnapshot({ runDir }), { code: 'ENOENT' })
  assert.equal(await readFile(first, 'utf8'), 'after')
  assert.equal(await readFile(second, 'utf8'), 'after')
})

void test('a relative link inside a directory is restored as it was', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-links-'))
  const directory = join(work, 'directory')
  await mkdir(directory)
  await symlink('./target', join(directory, 'link'))
  const runDir = join(work, 'runs', 'r1')

  await createSnapshot({ runDir, files: [directory] })
  await rm(directory, { recursive: true })
  await restoreSnapshot({ runDir })
  assert.equal(await readlink(join(directory, 'link')), './target')
})

void test('pruning keeps the newest runs and whatever is not a run', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-runs-prune-'))
  const ids = Array.from({ length: 22 }, (_, index) =>
    createRunId(new Date(Date.UTC(2026, 0, index + 1)), () => 0.5),
  )
  for (const name of [...ids, '0-notes']) await mkdir(join(work, name))

  assert.deepEqual(await pruneRuns(work), ids.slice(0, 2))
  assert.deepEqual(
    (await listRuns(work)).map(({ runId }) => runId),
    ['0-notes', ...ids.slice(2)],
  )
})

void test('a config written through a link is put back', async () => {
  const work = await mkdtemp(join(tmpdir(), 'machine-run-'))
  const target = join(work, 'dotfiles.json')
  const link = join(work, 'config.json')
  await writeFile(target, '{"before":true}')
  await symlink(target, link)
  const files = [link, join(work, 'missing.json'), target]

  assert.deepEqual(await resolveLinkedFiles(files), [await realpath(target)])

  const runDir = join(work, 'runs', 'r1')
  await createSnapshot({
    runDir,
    files: [link, ...(await resolveLinkedFiles([link]))],
  })
  await writeFile(link, '{"after":true}')
  await restoreSnapshot({ runDir })

  assert.equal(await readlink(link), target)
  assert.equal(await readFile(link, 'utf8'), '{"before":true}')
})
