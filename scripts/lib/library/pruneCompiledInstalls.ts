import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { isInstalledSkillRetired } from './isInstalledSkillRetired'
import type { PruneCompiledInstallsInput } from './types/PruneCompiledInstallsInput'

/**
 * Removes what an earlier run installed for this target and this one does not:
 * symlinks into its compiled skills, and copies that carry its marker. Every
 * other entry belongs to someone else and stays.
 */
export const pruneCompiledInstalls = async (
  input: PruneCompiledInstallsInput,
): Promise<string[]> => {
  const { linkDir, names, dryRun } = input
  const current = new Set(names)
  const entries = await readdir(linkDir, { withFileTypes: true }).catch(
    () => [],
  )
  const removed: string[] = []

  for (const entry of entries) {
    if (current.has(entry.name)) continue
    if (!(await isInstalledSkillRetired(entry, input))) continue
    if (!dryRun)
      await rm(join(linkDir, entry.name), { recursive: true, force: true })
    removed.push(entry.name)
  }

  return removed
}
