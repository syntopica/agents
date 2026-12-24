import { rm } from 'node:fs/promises'
import { restoreMovedFile } from './restoreMovedFile'
import type { RestorePlan } from './types/RestorePlan'

export const applyRestore = async (plan: RestorePlan): Promise<void> => {
  for (const file of plan.pending) await restoreMovedFile(file)
  for (const { storedPath } of plan.finished)
    await rm(storedPath, { force: true })
}
