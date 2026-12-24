import { hashFile } from './hashFile'
import { pathExists } from './pathExists'
import type { MovedFile } from './types/MovedFile'
import type { RestorePlan } from './types/RestorePlan'

/**
 * Sorts what a restore still has to do from what an earlier, interrupted one
 * already did. With the stored copy gone the file is back, whatever Codex has
 * written to it since; with both present only the recorded contents count.
 */
export const planRestore = async (files: MovedFile[]): Promise<RestorePlan> => {
  const plan: RestorePlan = { pending: [], finished: [], collisions: [] }
  for (const file of files) {
    if (!(await pathExists(file.originalPath))) plan.pending.push(file)
    else if (
      !(await pathExists(file.storedPath)) ||
      (await hashFile(file.originalPath)) === file.sha256
    )
      plan.finished.push(file)
    else plan.collisions.push(`restore destination exists: ${file.name}`)
  }
  return plan
}
