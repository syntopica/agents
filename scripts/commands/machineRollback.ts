import { homedir } from 'node:os'
import { join } from 'node:path'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { MACHINE_ROLLBACK_FLAGS } from '../lib/machine/cli/constants/MACHINE_ROLLBACK_FLAGS'
import { flagValue } from '../lib/machine/cli/flagValue'
import { resolveRunsDir } from '../lib/machine/cli/resolveRunsDir'
import { printRunReport } from '../lib/machine/report/printRunReport'
import { toFailedRunReport } from '../lib/machine/report/toFailedRunReport'
import { toRunReport } from '../lib/machine/report/toRunReport'
import { listRuns } from '../lib/machine/runs/listRuns'
import { restoreSnapshot } from '../lib/machine/runs/restoreSnapshot'

export const main = async () => {
  // An unrecognised flag such as --help must never fall through to a real rollback.
  assertKnownFlags(process.argv, MACHINE_ROLLBACK_FLAGS)

  const home = homedir()
  const asJson = process.argv.includes('--json')
  const runsDir = resolveRunsDir(home)
  const runs = await listRuns(runsDir)

  const requested = flagValue(process.argv, '--to') ?? runs.at(-1)?.runId

  if (!requested) {
    printRunReport(
      toFailedRunReport({
        runId: 'rollback',
        profile: 'full',
        messages: ['no runs to roll back'],
      }),
      asJson,
    )
    return
  }

  const restored = await restoreSnapshot({ runDir: join(runsDir, requested) })

  const report = toRunReport({
    runId: requested,
    profile: 'full',
    domains: [
      {
        domain: 'machine',
        status: 'changed',
        changes: restored.length,
        messages: restored.map((path) => `restored ${path}`),
      },
    ],
  })

  printRunReport(report, asJson)
}
