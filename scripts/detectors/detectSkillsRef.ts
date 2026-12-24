import { runSkillsRef } from '../runners/runSkillsRef'
import type { SkillsRefMethod } from './types/SkillsRefMethod'

/**
 * Finds an installed skills-ref. It is asked for its help and not to check a
 * skill: a tool that rejects the skill would read as a tool that is missing.
 */
export const detectSkillsRef = (): SkillsRefMethod | undefined =>
  (['venv', 'pipx', 'path'] as const).find(
    (method) => runSkillsRef(method, ['--help']).status === 0,
  )
