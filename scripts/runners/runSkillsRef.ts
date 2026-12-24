import { spawnSync, type StdioOptions } from 'node:child_process'
import { SKILLS_REF_COMMANDS } from '../constants/SKILLS_REF_COMMANDS'
import type { SkillsRefMethod } from '../detectors/types/SkillsRefMethod'

/** Runs skills-ref without a shell, so a path with a space stays one argument. */
export const runSkillsRef = (
  method: SkillsRefMethod,
  args: string[],
  stdio: StdioOptions = 'pipe',
) => {
  const [command, ...prefix] = SKILLS_REF_COMMANDS[method]
  return spawnSync(command, [...prefix, ...args], { stdio, encoding: 'utf8' })
}
