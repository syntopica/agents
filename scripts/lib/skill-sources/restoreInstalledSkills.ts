import { cp, rm } from 'node:fs/promises'
import { join } from 'node:path'

export const restoreInstalledSkills = async (
  skills: readonly string[],
  installedSkillsDir: string,
  backupDir: string,
): Promise<void> => {
  for (const skill of skills) {
    const installedPath = join(installedSkillsDir, skill)
    await rm(installedPath, { recursive: true, force: true })
    await cp(join(backupDir, skill), installedPath, {
      recursive: true,
      verbatimSymlinks: true,
    })
  }
}
