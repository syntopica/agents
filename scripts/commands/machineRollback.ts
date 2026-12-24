import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { MACHINE_ROLLBACK_FLAGS } from '../lib/machine/cli/constants/MACHINE_ROLLBACK_FLAGS'
import { flagValue } from '../lib/machine/cli/flagValue'
import { resolveRunsDir } from '../lib/machine/cli/resolveRunsDir'
import { resolveServicesPaths } from '../lib/machine/cli/resolveServicesPaths'
import { read as readServices } from '../lib/machine/domains/services/read'
import { reloadRestoredUnits } from '../lib/machine/domains/services/reloadRestoredUnits'
import { runCommand } from '../lib/machine/exec/runCommand'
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

  const servicesPaths = resolveServicesPaths({
    home,
    platform: process.platform,
  })
  const before = await readServices(servicesPaths)
  const restored = await restoreSnapshot({ runDir: join(runsDir, requested) })
  const units = await reloadRestoredUnits({
    files: restored
      .filter((path) => dirname(path) === servicesPaths.directory)
      .map((path) => basename(path)),
    before,
    after: await readServices(servicesPaths),
    paths: servicesPaths,
    uid: process.getuid?.() ?? 0,
    run: runCommand,
  })

  const report = toRunReport({
    runId: requested,
    profile: 'full',
    domains: [
      {
        domain: 'machine',
        status: units.failed.length === 0 ? 'changed' : 'failed',
        changes: restored.length,
        messages: [
          ...restored.map((path) => `restored ${path}`),
          ...units.stopped.map((file) => `stopped ${file}`),
          ...units.reloaded.map((file) => `reloaded ${file}`),
          ...units.failed.map((message) => `reload by hand ${message}`),
        ],
      },
    ],
  })

  printRunReport(report, asJson)
}
