import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { populateCanonicalSkillsDir } from './populateCanonicalSkillsDir'

void test('a skill of the user stays, whatever its name starts with', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'canonical-skills-'))
  const source = join(dir, 'source')
  const target = join(dir, 'target')
  await mkdir(join(source, 'core', 'ours'), { recursive: true })
  await writeFile(join(source, 'core', 'ours', 'SKILL.md'), 'ours')
  await mkdir(join(target, 'brp-of-the-user'), { recursive: true })
  await mkdir(join(target, 'busirocket-notes'))

  await populateCanonicalSkillsDir({
    source,
    target,
    skillNames: ['core/ours'],
  })

  assert.deepEqual(
    new Set(await readdir(target)),
    new Set(['brp-of-the-user', 'busirocket-notes', 'core']),
  )
})
