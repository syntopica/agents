import { promises as fs } from 'node:fs'
import path from 'node:path'
import { parseSkillNameFromContent } from '../../../parsers/parseSkillNameFromContent'
import { parseDescription } from '../parsers/parseDescription'
import { parseFrontmatter } from '../parsers/parseFrontmatter'
import type { LlmsSkillEntry } from '../types/LlmsSkillEntry'
import { listSkillDirs } from './listSkillDirs'

/** The tracked skills, by name. */
export const collectLlmsSkills = async (skillsDir: string) => {
  const skills: LlmsSkillEntry[] = []
  for (const skillPath of await listSkillDirs(skillsDir)) {
    const file = path.join(skillPath, 'SKILL.md')
    const content = await fs.readFile(file, 'utf8')
    skills.push({
      name: parseSkillNameFromContent(content, file),
      description: parseDescription(parseFrontmatter(content)?.raw ?? ''),
      skillPath,
    })
  }
  return skills.sort((a, b) => a.name.localeCompare(b.name))
}
