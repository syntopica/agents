import type { SkillsRefMethod } from '../detectors/types/SkillsRefMethod'
import { VENV_CLI } from './VENV_CLI'

/** How each installation of skills-ref is started, in the order they are tried. */
export const SKILLS_REF_COMMANDS: Record<
  SkillsRefMethod,
  [string, ...string[]]
> = {
  venv: [VENV_CLI],
  pipx: ['pipx', 'run', 'skills-ref'],
  path: ['skills-ref'],
}
