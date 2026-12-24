import type { CurationManifest } from './CurationManifest'
import type { SkillTarget } from './SkillTarget'

export interface PruneCompiledInstallsInput {
  manifest: CurationManifest
  target: SkillTarget
  /** The compiled skills of this target, which its symlinks point into. */
  outputRoot: string
  linkDir: string
  /** The names this run installs. */
  names: string[]
  /** Some entry has no directory, so an absent skill is not proof it left. */
  incomplete: boolean
  dryRun: boolean
}
