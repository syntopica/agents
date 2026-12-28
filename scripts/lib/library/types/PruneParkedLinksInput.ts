import type { CurationManifest } from './CurationManifest'
import type { SkillTarget } from './SkillTarget'

export interface PruneParkedLinksInput {
  manifest: CurationManifest
  target: SkillTarget
  skillsRoot: string
  linkDir: string
  keep: string[]
  dryRun: boolean
}
