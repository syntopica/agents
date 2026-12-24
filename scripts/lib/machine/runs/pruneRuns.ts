import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { KEPT_RUNS } from './constants/KEPT_RUNS'
import { RUN_ID } from './constants/RUN_ID'
import { listRuns } from './listRuns'

/** Drops the oldest snapshots, which hold copies of configs with secrets. */
export const pruneRuns = async (runsDir: string) => {
  const runs = await listRuns(runsDir)
  const old = runs
    .map(({ runId }) => runId)
    .filter((runId) => RUN_ID.test(runId))
    .slice(0, -KEPT_RUNS)

  for (const runId of old) {
    await rm(join(runsDir, runId), { recursive: true, force: true })
  }

  return old
}
