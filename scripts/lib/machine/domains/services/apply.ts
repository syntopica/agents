import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { collectDriftedUnits } from './collectDriftedUnits'
import { reloadServiceUnit } from './reloadServiceUnit'
import type { ApplyInput } from './types/ApplyInput'
import type { DriftedServiceUnit } from './types/DriftedServiceUnit'
import type { ServicesApplyResult } from './types/ServicesApplyResult'
import { undoUnitWrite } from './undoUnitWrite'

/**
 * Writes every drifted unit file, then loads it in its init system. A file whose
 * unit does not load is undone, so the next apply plans it again. Undeclared
 * units are never removed: the planner emits only create and update, so the
 * hand-written LaunchAgents stay untouched until they are declared.
 */
export const apply = async ({
  manifest,
  paths,
  state,
  uid,
  run,
}: ApplyInput): Promise<ServicesApplyResult> => {
  const result: ServicesApplyResult = { written: [], reloaded: [], failed: [] }
  const drifted = collectDriftedUnits({
    manifest,
    platform: paths.platform,
    state,
  })

  if (drifted.length === 0) {
    return result
  }

  await mkdir(paths.directory, { recursive: true })

  const written: DriftedServiceUnit[] = []

  for (const unit of drifted) {
    try {
      await writeFile(join(paths.directory, unit.file), unit.contents)
      written.push(unit)
    } catch (error) {
      result.failed.push(`${unit.file}: ${(error as Error).message}`)
    }
  }

  let isReady = true

  if (paths.platform === 'systemd') {
    const reloaded = await run(['systemctl', '--user', 'daemon-reload'])

    if (!reloaded.ok) {
      result.failed.push(`daemon-reload: ${reloaded.output}`)
      isReady = false
    }
  }

  for (const unit of written) {
    // Nothing can be loaded from files the init system has not read.
    const error = isReady
      ? await reloadServiceUnit({
          platform: paths.platform,
          unitPath: join(paths.directory, unit.file),
          unitFile: unit.file,
          uid,
          hasTimer: unit.hasTimer,
          run,
        })
      : 'not loaded'

    if (error === undefined) {
      result.written.push(unit.file)
      result.reloaded.push(unit.file)
    } else {
      await undoUnitWrite({
        directory: paths.directory,
        file: unit.file,
        state,
      })
      result.failed.push(`${unit.file}: ${error}`)
    }
  }

  return result
}
