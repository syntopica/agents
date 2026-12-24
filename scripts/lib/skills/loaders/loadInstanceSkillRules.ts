import { promises as fs } from 'node:fs'
import path from 'node:path'
import { parseSkillNameFromContent } from '../../../parsers/parseSkillNameFromContent'
import { isMissingFileError } from '../../machine/files/isMissingFileError'
import { listSkillDirs } from './listSkillDirs'
import type { LoadInstanceSkillRulesParsed } from './types/LoadInstanceSkillRulesParsed'
import type { LoadInstanceSkillRulesResult } from './types/LoadInstanceSkillRulesResult'

/**
 * The private skills directory's own `skill-rules.map.json`.
 *
 * It is a fragment, not a manifest: it carries entries only for the skills
 * that live beside it. The engine's manifest validates in both directions --
 * every skill needs an entry and every entry needs a directory -- so a
 * private skill cannot be declared in the tracked map without naming it
 * there, and the tracked map cannot name a skill a clone does not have.
 *
 * A private skill that needs no rules is a legitimate thing to have, so one
 * the fragment does not name, or a directory without a fragment, gets an entry
 * with no rules rather than failing.
 */
export const loadInstanceSkillRules = async (
  instanceDir: string,
): Promise<Record<string, LoadInstanceSkillRulesResult>> => {
  const entries: Record<string, LoadInstanceSkillRulesResult> = {}
  for (const skillDir of await listSkillDirs(instanceDir)) {
    const file = path.join(skillDir, 'SKILL.md')
    const name = parseSkillNameFromContent(
      await fs.readFile(file, 'utf8'),
      file,
    )
    entries[name] = { rules: [] }
  }

  const fragmentPath = path.join(instanceDir, 'skill-rules.map.json')

  const raw = await fs
    .readFile(fragmentPath, 'utf8')
    .catch((error: unknown) => {
      if (isMissingFileError(error)) return undefined
      throw error
    })
  if (raw === undefined) {
    return entries
  }

  const parsed = JSON.parse(raw) as LoadInstanceSkillRulesParsed

  return { ...entries, ...parsed.skills }
}
