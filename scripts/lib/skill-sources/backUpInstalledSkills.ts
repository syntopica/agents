import { access, cp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

/** Copies the skills that are installed into `backupDir` and names them. */
export const backUpInstalledSkills = async (
  skills: readonly string[],
  installedSkillsDir: string,
  backupDir: string,
): Promise<string[]> => {
  const backedUp: string[] = []
  for (const skill of skills) {
    const installedPath = join(installedSkillsDir, skill)
    const exists = await access(installedPath)
      .then(() => true)
      .catch(() => false)
    if (!exists) continue
    await mkdir(backupDir, { recursive: true, mode: 0o700 })
    await cp(installedPath, join(backupDir, skill), {
      recursive: true,
      verbatimSymlinks: true,
    })
    backedUp.push(skill)
  }
  return backedUp
}
