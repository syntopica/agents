import type { SkillSource } from './SkillSource'

export interface ReinstallSkillSourceInput {
  source: SkillSource
  applyArgs: string[]
  installedSkillsDir: string
  libraryDir: string
  backupDir: string
}
