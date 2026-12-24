import { join } from 'node:path'
import { reloadServiceUnit } from './reloadServiceUnit'
import { toStopCommand } from './toStopCommand'
import type { ReloadRestoredUnitsInput } from './types/ReloadRestoredUnitsInput'
import type { ReloadRestoredUnitsResult } from './types/ReloadRestoredUnitsResult'

/**
 * Makes the init system follow unit files a rollback changed: it stops the
 * units whose file is gone and loads the others again.
 */
export const reloadRestoredUnits = async ({
  files,
  before,
  after,
  paths,
  uid,
  run,
}: ReloadRestoredUnitsInput): Promise<ReloadRestoredUnitsResult> => {
  const { platform, directory } = paths
  const result: ReloadRestoredUnitsResult = {
    stopped: [],
    reloaded: [],
    failed: [],
  }
  const changed = files.filter((file) => before[file] !== after[file])

  for (const file of changed.filter((name) => after[name] === undefined)) {
    const outcome = await run(toStopCommand({ platform, unitFile: file, uid }))
    // A unit that was not loaded cannot be stopped, which is just as good.
    if (outcome.ok) result.stopped.push(file)
  }

  if (platform === 'systemd' && changed.length > 0) {
    const reloaded = await run(['systemctl', '--user', 'daemon-reload'])
    if (!reloaded.ok) {
      result.failed.push(`daemon-reload: ${reloaded.output}`)
    }
  }

  for (const file of changed.filter((name) => after[name] !== undefined)) {
    const timer = file.replace(/\.service$/u, '.timer')
    const error = await reloadServiceUnit({
      platform,
      unitPath: join(directory, file),
      unitFile: file,
      uid,
      hasTimer: after[timer] !== undefined,
      run,
    })

    if (error === undefined) {
      result.reloaded.push(file)
    } else {
      result.failed.push(`${file}: ${error}`)
    }
  }

  return result
}
