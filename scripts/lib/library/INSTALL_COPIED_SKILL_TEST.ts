import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { installCopiedSkill } from './installCopiedSkill'
import { linkStrategyForTarget } from './linkStrategyForTarget'
import { pathIsAbsent } from './pathIsAbsent'
import type { PlannedLink } from './types/PlannedLink'

void test('antigravity takes copies, and claude keeps symlinks', () => {
  assert.equal(linkStrategyForTarget('antigravity'), 'copy')
  assert.equal(linkStrategyForTarget('claude'), 'symlink')
})

void test('a copied skill replaces its own copy and spares every other directory', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rocket-agents-copy-'))
  try {
    const compiled = join(root, 'compiled', 'brainstorming')
    await mkdir(compiled, { recursive: true })
    await writeFile(join(compiled, 'SKILL.md'), 'second revision')
    const linkDir = join(root, 'skills')
    const link: PlannedLink = {
      name: 'brainstorming',
      target: compiled,
      entryKey: 'superpowers:brainstorming',
      logicalName: 'brainstorming',
    }

    const planned = await installCopiedSkill(link, linkDir, 'antigravity', true)
    assert.equal(planned.kind, 'created')
    assert.equal(await pathIsAbsent(join(linkDir, 'brainstorming')), true)

    await installCopiedSkill(link, linkDir, 'antigravity', false)
    await writeFile(
      join(linkDir, 'brainstorming', 'SKILL.md'),
      'first revision',
    )
    assert.equal(
      (await installCopiedSkill(link, linkDir, 'antigravity', false)).kind,
      'created',
    )
    assert.equal(
      await readFile(join(linkDir, 'brainstorming', 'SKILL.md'), 'utf8'),
      'second revision',
    )

    // A complete skill of someone else, with a file the library copy lacks.
    const handwritten = join(linkDir, 'handwritten')
    await mkdir(handwritten, { recursive: true })
    await writeFile(join(handwritten, 'SKILL.md'), 'by hand')
    await writeFile(join(handwritten, 'notes.md'), 'mine')
    const foreign: PlannedLink = { ...link, name: 'handwritten' }
    const outcome = await installCopiedSkill(
      foreign,
      linkDir,
      'antigravity',
      false,
    )
    assert.equal(outcome.kind, 'foreign')
    assert.equal(
      await readFile(join(handwritten, 'SKILL.md'), 'utf8'),
      'by hand',
    )
    assert.equal(await pathIsAbsent(join(handwritten, 'notes.md')), false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
