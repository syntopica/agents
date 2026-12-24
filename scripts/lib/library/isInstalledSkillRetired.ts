import type { Dirent } from 'node:fs'
import { join } from 'node:path'
import { isLinkInto } from './isLinkInto'
import { isSkillFannedOut } from './isSkillFannedOut'
import { readCopyMarker } from './readCopyMarker'
import type { PruneCompiledInstallsInput } from './types/PruneCompiledInstallsInput'

/** Whether an entry this run does not install was installed by an earlier one. */
export const isInstalledSkillRetired = async (
  entry: Dirent,
  {
    manifest,
    target,
    outputRoot,
    linkDir,
    incomplete,
  }: PruneCompiledInstallsInput,
): Promise<boolean> => {
  const path = join(linkDir, entry.name)
  if (entry.isSymbolicLink()) return isLinkInto(path, outputRoot)
  if (!entry.isDirectory()) return false

  const marker = await readCopyMarker(path)
  if (marker?.target !== target) return false
  return !incomplete || !isSkillFannedOut(manifest, marker.entryKey, target)
}
