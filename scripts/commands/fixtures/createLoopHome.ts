import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { LANE_SKILLS } from '../../lib/library/learning/constants/LANE_SKILLS'
import { TRANSCRIPT_WITH_SKILL_CALL } from '../../lib/library/learning/fixtures/TRANSCRIPT_WITH_SKILL_CALL'
import { resolveTargetSkillName } from '../../lib/library/resolveTargetSkillName'

/** A home where library:loop can run; the router audit passes with every lane's skill. */
export const createLoopHome = async (lanes: typeof LANE_SKILLS) => {
  const home = await mkdtemp(join(tmpdir(), 'library-loop-'))
  const library = join(home, '.agents')
  const project = join(home, '.claude', 'projects', 'one')
  const skills = [
    ...new Set(
      Object.values(lanes).flatMap((lane) =>
        lane === 'policy-only' ? [] : lane,
      ),
    ),
  ]

  for (const skill of skills)
    for (const directory of [
      join(library, 'skills', skill),
      join(
        library,
        'compiled',
        'codex',
        'skills',
        resolveTargetSkillName(skill, 'codex'),
      ),
    ]) {
      await mkdir(directory, { recursive: true })
      await writeFile(
        join(directory, 'SKILL.md'),
        `---\nname: ${JSON.stringify(skill)}\ndescription: A skill\n---\n`,
      )
    }
  await mkdir(library, { recursive: true })
  await writeFile(
    join(library, 'curation.json'),
    JSON.stringify({
      version: 1,
      entries: Object.fromEntries(
        skills.map((skill) => [skill, { state: 'adopted' }]),
      ),
    }),
  )
  await mkdir(project, { recursive: true })
  await writeFile(join(project, 'one.jsonl'), TRANSCRIPT_WITH_SKILL_CALL)

  return home
}
