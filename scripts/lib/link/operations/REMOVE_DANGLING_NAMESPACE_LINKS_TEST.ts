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

void test('a link through the real checkout path behind the alias is removed too', async () => {
  const root = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), 'dangling-alias-')),
  )
  const checkout = path.join(root, 'checkout')
  const alias = path.join(root, 'alias')
  const curated = path.join(root, 'curated')
  await fs.mkdir(path.join(checkout, 'kept'), { recursive: true })
  await fs.mkdir(curated, { recursive: true })
  await fs.symlink(checkout, alias)
  await fs.symlink('../checkout/retired', path.join(curated, 'retired'))
  await fs.symlink('../checkout/kept', path.join(curated, 'kept'))

  const removed = await removeDanglingNamespaceLinks(curated, alias)

  assert.deepEqual(removed, ['retired'])
  assert.deepEqual(await fs.readdir(curated), ['kept'])
  await fs.rm(root, { recursive: true, force: true })
})

void test('a missing curated directory is an empty cleanup, not an error', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dangling-absent-'))
  await fs.mkdir(path.join(root, 'canonical'))

  const removed = await removeDanglingNamespaceLinks(
    path.join(root, 'no-claude', 'skills'),
    path.join(root, 'canonical'),
  )

  assert.deepEqual(removed, [])
  await fs.rm(root, { recursive: true, force: true })
})

void test('a target that cannot be inspected aborts and keeps its link', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dangling-locked-'))
  const canonical = path.join(root, 'canonical')
  const curated = path.join(root, 'curated')
  await fs.mkdir(path.join(canonical, 'locked', 'skill'), { recursive: true })
  await fs.mkdir(curated)
  await fs.symlink(
    path.join(canonical, 'locked', 'skill'),
    path.join(curated, 'skill'),
  )
  await fs.chmod(path.join(canonical, 'locked'), 0o000)
  try {
    await assert.rejects(removeDanglingNamespaceLinks(curated, canonical))
    assert.deepEqual(await fs.readdir(curated), ['skill'])
  } finally {
    await fs.chmod(path.join(canonical, 'locked'), 0o700)
    await fs.rm(root, { recursive: true, force: true })
  }
})

void test('relative targets resolve from the physical curated directory', async () => {
  const root = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), 'dangling-physical-')),
  )
  const canonical = path.join(root, 'home', 'canonical')
  const physical = path.join(root, 'elsewhere', 'deep', 'curated')
  const logical = path.join(root, 'home', 'curated')
  await fs.mkdir(canonical, { recursive: true })
  await fs.mkdir(physical, { recursive: true })
  await fs.symlink(physical, logical)
  // From the logical directory this would land in canonical/; physically it does not.
  await fs.symlink('../canonical/gone', path.join(physical, 'foreign'))

  const removed = await removeDanglingNamespaceLinks(logical, canonical)

  assert.deepEqual(removed, [])
  assert.deepEqual(await fs.readdir(physical), ['foreign'])
  await fs.rm(root, { recursive: true, force: true })
})
