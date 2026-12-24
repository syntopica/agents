import type { PlannedLink } from './PlannedLink'
import type { SkillTarget } from './SkillTarget'

export interface CompileLibraryTargetInput {
  planned: PlannedLink[]
  outputRoot: string
  target: SkillTarget
  dryRun: boolean
}
