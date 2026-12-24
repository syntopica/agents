import assert from 'node:assert/strict'
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { applyCapabilityLinks } from './applyCapabilityLinks'
import { planCapabilityLinks } from './planCapabilityLinks'
import type { CapabilityTarget } from './types/CapabilityTarget'
import { verifyCapabilityLinks } from './verifyCapabilityLinks'

void test('capability links plan, apply, verify, and converge', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'capability-links-'))
  const source = join(dir, 'source')
  const targetPath = join(dir, 'client', 'rules')
  await mkdir(source)
  await writeFile(join(source, 'rule.md'), 'rule')
  const target: CapabilityTarget = {
    id: 'client-rules',
    capability: 'rules',
    support: 'supported',
    detectPaths: [dir],
    links: [{ source, target: targetPath, method: 'symlink' }],
  }

  assert.deepEqual(await planCapabilityLinks(target), [
    { target: targetPath, operation: 'add' },
  ])
  assert.equal((await applyCapabilityLinks(target)).linked, 1)
  assert.deepEqual(await planCapabilityLinks(target), [])
  assert.equal((await verifyCapabilityLinks(target))[0]?.status, 'healthy')
})

void test('verification reports stale and broken links', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'capability-stale-'))
  const expected = join(dir, 'expected')
  const other = join(dir, 'other')
  const stale = join(dir, 'stale')
  const broken = join(dir, 'broken')
  await mkdir(expected)
  await mkdir(other)
  await symlink(other, stale)
  await symlink(join(dir, 'missing'), broken)
  const staleTarget: CapabilityTarget = {
    id: 'stale',
    capability: 'skills',
    support: 'supported',
    detectPaths: [dir],
    links: [{ source: expected, target: stale, method: 'symlink' }],
  }
  const brokenTarget: CapabilityTarget = {
    id: 'broken',
    capability: 'skills',
    support: 'supported',
    detectPaths: [dir],
    links: [{ source: expected, target: broken, method: 'symlink' }],
  }

  assert.equal((await verifyCapabilityLinks(staleTarget))[0]?.status, 'stale')
  assert.equal((await verifyCapabilityLinks(brokenTarget))[0]?.status, 'broken')
})

void test('unsupported capabilities remain visible and are never applied', async () => {
  const target: CapabilityTarget = {
    id: 'client-plugins',
    capability: 'plugins',
    support: 'unsupported',
    reason: 'No compatible plugin declaration mechanism',
    detectPaths: [],
    links: [],
  }
  assert.equal((await applyCapabilityLinks(target)).status, 'unsupported')
  assert.equal((await verifyCapabilityLinks(target))[0]?.status, 'unsupported')
})

void test('a copy keeps what was edited in the target, and only that', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'capability-copy-'))
  const state = join(dir, 'state')
  const file = join(dir, 'client', 'default.rules')
  const folder = join(dir, 'client', 'rules')
  const source = join(dir, 'source')
  await mkdir(join(source, 'rules'), { recursive: true })
  await writeFile(join(source, 'default.rules'), 'one')
  await writeFile(join(source, 'rules', 'a.md'), 'one')
  const target: CapabilityTarget = {
    id: 'client-rules',
    capability: 'rules',
    support: 'supported',
    detectPaths: [dir],
    links: [
      { source: join(source, 'default.rules'), target: file, method: 'copy' },
      { source: join(source, 'rules'), target: folder, method: 'copy' },
    ],
  }

  // A new version over an untouched copy leaves nothing behind.
  await applyCapabilityLinks(target, state)
  await writeFile(join(source, 'default.rules'), 'two')
  assert.equal((await applyCapabilityLinks(target, state)).copied, 1)
  assert.deepEqual(await readdir(state), ['copied.json'])

  await writeFile(file, 'two\napproved in the client')
  await writeFile(join(folder, 'own.md'), 'mine')
  assert.equal((await applyCapabilityLinks(target, state)).copied, 2)
  assert.equal(await readFile(file, 'utf8'), 'two')
  const kept = await Promise.all(
    (await readdir(join(state, 'backups'))).map(async (run) =>
      readdir(join(state, 'backups', run, dir, 'client'), { recursive: true }),
    ),
  )
  assert.deepEqual(
    new Set(kept.flat()),
    new Set(['default.rules', 'rules', 'rules/a.md', 'rules/own.md']),
  )
})

void test('the first link keeps a file that was already there', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'capability-first-'))
  const state = join(dir, 'state')
  const source = join(dir, 'source')
  const target = join(dir, 'target')
  await writeFile(source, 'built')
  await writeFile(target, 'by hand')

  await applyCapabilityLinks(
    {
      id: 'client-rules',
      capability: 'rules',
      support: 'supported',
      detectPaths: [],
      links: [{ source, target, method: 'copy' }],
    },
    state,
  )
  const [run] = await readdir(join(state, 'backups'))
  assert.equal(
    await readFile(join(state, 'backups', run ?? '', target), 'utf8'),
    'by hand',
  )
})

void test('a copy that is no longer made is removed, and only that one', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'capability-retired-'))
  const state = join(dir, 'state')
  const source = join(dir, 'source')
  const skills = join(dir, 'client', 'skills')
  const link = (name: string) => ({
    source: join(source, name),
    target: join(skills, name),
    method: 'copy' as const,
  })
  const target: CapabilityTarget = {
    id: 'client-skills',
    capability: 'skills',
    support: 'supported',
    detectPaths: [],
    copiesDir: skills,
    links: ['kept', 'retired', 'edited'].map(link),
  }
  for (const name of ['kept', 'retired', 'edited']) {
    await mkdir(join(source, name), { recursive: true })
    await writeFile(join(source, name, 'SKILL.md'), name)
  }
  await applyCapabilityLinks(target, state)
  await mkdir(join(skills, 'theirs'))
  await writeFile(join(skills, 'edited', 'SKILL.md'), 'changed by hand')

  const { cleaned } = await applyCapabilityLinks(
    { ...target, links: [link('kept')] },
    state,
  )
  assert.deepEqual(new Set(cleaned), new Set(['retired', 'edited']))
  assert.deepEqual(new Set(await readdir(skills)), new Set(['kept', 'theirs']))
  const [run] = await readdir(join(state, 'backups'))
  assert.equal(
    await readFile(
      join(state, 'backups', run ?? '', skills, 'edited', 'SKILL.md'),
      'utf8',
    ),
    'changed by hand',
  )
})
