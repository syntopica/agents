import { join } from 'node:path'
import { acquireGuidanceLock } from './acquireGuidanceLock'
import { listGuidanceRuns } from './listGuidanceRuns'
import { restoreGuidanceRun } from './restoreGuidanceRun'
import type { GuidanceRollbackOptions } from './types/GuidanceRollbackOptions'
import type { GuidanceRunReport } from './types/GuidanceRunReport'

export const guidanceRollback = async (
  options: GuidanceRollbackOptions,
): Promise<GuidanceRunReport> => {
  const runsDir = join(options.stateDir, 'runs')
  const complete = await listGuidanceRuns(runsDir, 'complete')
  const runId = options.runId ?? complete.at(-1) ?? 'rollback'
  const report = { runId, snapshotDir: join(runsDir, runId), warnings: [] }
  if (!(await listGuidanceRuns(runsDir, 'manifest.json')).includes(runId))
    return {
      ...report,
      ok: false,
      applied: false,
      errors: ['no guidance run with a snapshot is available for rollback'],
    }
  try {
    // A lock without a readable owner is stale once the longest sync is over.
    const releaseLock = await acquireGuidanceLock(
      join(options.stateDir, 'lock'),
      `rollback-${runId}`,
      930_000,
    )
    try {
      const warnings = await restoreGuidanceRun(options, report.snapshotDir)
      return { ...report, ok: true, applied: true, errors: [], warnings }
    } finally {
      await releaseLock()
    }
  } catch (error) {
    return {
      ...report,
      ok: false,
      applied: false,
      errors: [
        error instanceof Error ? error.message : 'guidance rollback failed',
      ],
    }
  }
}
