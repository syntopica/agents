import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installFakeTool } from './installFakeTool'

/** A home with one installed skill, a manifest that pins its source and a `git` that agrees with the pin. */
export const createSkillSourceHome = async () => {
  const home = await mkdtemp(join(tmpdir(), 'skill-source-home-'))
  const skill = join(home, '.claude', 'skills', 'better-ui')
  const manifest = join(home, 'skills.json')
  const commit = 'a'.repeat(40)
  await mkdir(skill, { recursive: true })
  await writeFile(join(skill, 'SKILL.md'), 'installed\n')
  await writeFile(
    manifest,
    JSON.stringify({
      version: 1,
      sources: [
        {
          id: 'ui',
          source: 'owner/repository',
          resolvedCommit: commit,
          skills: ['better-ui'],
          targets: ['claude'],
        },
      ],
    }),
  )
  await installFakeTool(join(home, 'bin', 'git'), `echo "${commit}\tHEAD"`)
  return {
    home,
    manifest,
    skillFile: join(skill, 'SKILL.md'),
    library: join(home, 'library'),
    env: {
      HOME: home,
      PATH: `${join(home, 'bin')}:/usr/bin:/bin`,
      AGENTS_LIBRARY_DIR: join(home, 'library'),
    },
  }
}
