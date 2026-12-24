import { promises as fs } from 'node:fs'
import { join } from 'node:path'

/** Skill directories under a client's skill root, including one bundle level. */
export const listSkillNames = async (
  root: string,
  nested = true,
): Promise<string[]> => {
  const names = await fs.readdir(root).catch(() => [])
  const found = await Promise.all(
    names.map(async (name) => {
      const isSkill = await fs.access(join(root, name, 'SKILL.md')).then(
        () => true,
        () => false,
      )
      if (isSkill) return [name]
      return nested ? listSkillNames(join(root, name), false) : []
    }),
  )
  return found.flat()
}
