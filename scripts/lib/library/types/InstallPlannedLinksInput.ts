import type { PlannedLink } from './PlannedLink'
import type { SkillTarget } from './SkillTarget'

export interface InstallPlannedLinksInput {
  links: PlannedLink[]
  linkDir: string
  libraryDir: string
  target: SkillTarget
  dryRun: boolean
}
