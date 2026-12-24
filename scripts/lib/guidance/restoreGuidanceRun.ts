import { join } from 'node:path'
import { createGuidanceRunId } from './createGuidanceRunId'
import { createGuidanceSnapshot } from './createGuidanceSnapshot'
import { guidanceTargets } from './guidanceTargets'
import { restoreGuidanceSnapshot } from './restoreGuidanceSnapshot'
import type { GuidanceRollbackOptions } from './types/GuidanceRollbackOptions'

/**
 * Saves the current files as a run of their own before restoring. That run gets
 * no `complete` marker, so only an explicit --run goes back to it.
 */
export const restoreGuidanceRun = async (
  options: GuidanceRollbackOptions,
  snapshotDir: string,
): Promise<string[]> => {
  const targets = guidanceTargets(options)
  const savedRunId = createGuidanceRunId()
  await createGuidanceSnapshot({
    snapshotDir: join(options.stateDir, 'runs', savedRunId),
    targets,
  })
  const saved = `the files as they were before this rollback are saved; to put them back: guidance:rollback --run ${savedRunId}`
  try {
    await restoreGuidanceSnapshot(snapshotDir, targets)
  } catch (error) {
    throw new Error(
      `${error instanceof Error ? error.message : 'guidance restore failed'}; ${saved}`,
      { cause: error },
    )
  }
  return [saved]
}
