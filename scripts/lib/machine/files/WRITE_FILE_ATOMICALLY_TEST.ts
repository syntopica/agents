import assert from 'node:assert/strict'
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { writeFileAtomically } from './writeFileAtomically'

void test('a rewrite keeps the mode and a new file is private', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'machine-write-'))
  const existing = join(dir, 'existing')
  await writeFile(existing, 'old')
  await chmod(existing, 0o640)

  await writeFileAtomically(existing, 'new')
  await writeFileAtomically(join(dir, 'sub', 'created'), 'new')

  assert.equal(await readFile(existing, 'utf8'), 'new')
  assert.equal((await stat(existing)).mode & 0o777, 0o640)
  assert.equal((await stat(join(dir, 'sub', 'created'))).mode & 0o777, 0o600)
})

void test('a linked file is replaced where the link points', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'machine-write-'))
  const link = join(dir, 'link')
  await writeFile(join(dir, 'real'), 'old')
  await symlink(join(dir, 'real'), link)

  await writeFileAtomically(link, 'new')

  assert.equal((await lstat(link)).isSymbolicLink(), true)
  assert.equal(await readFile(join(dir, 'real'), 'utf8'), 'new')
})

void test('a write that fails leaves no temporary file behind', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'machine-write-'))
  await mkdir(join(dir, 'taken'))

  await assert.rejects(writeFileAtomically(join(dir, 'taken'), 'new'))
  assert.deepEqual(await readdir(dir), ['taken'])
})
