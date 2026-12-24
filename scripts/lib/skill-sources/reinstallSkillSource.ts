import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { backUpInstalledSkills } from './backUpInstalledSkills'
import { importInstalledSkillSource } from './importInstalledSkillSource'
import { restoreInstalledSkills } from './restoreInstalledSkills'
import { runSkillkit } from './runSkillkit'
import type { ReinstallSkillSourceInput } from './types/ReinstallSkillSourceInput'

/**
 * Installs one source fresh. skillkit skips a skill that already exists unless
 * --force, and --force also overrides a failed security scan, so the installed
 * copies are removed first and put back when the install does not succeed.
 */
export const reinstallSkillSource = async ({
  source,
  applyArgs,
  installedSkillsDir,
  libraryDir,
  backupDir,
}: ReinstallSkillSourceInput): Promise<void> => {
  const backedUp = await backUpInstalledSkills(
    source.skills,
    installedSkillsDir,
    backupDir,
  )
  try {
    for (const skill of backedUp)
      await rm(join(installedSkillsDir, skill), {
        recursive: true,
        force: true,
      })
    runSkillkit(applyArgs)
    await importInstalledSkillSource(source, installedSkillsDir, libraryDir)
  } catch (error) {
    await restoreInstalledSkills(backedUp, installedSkillsDir, backupDir)
    throw error
  }
}
