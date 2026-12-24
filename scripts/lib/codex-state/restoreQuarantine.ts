import { join } from 'node:path'
import { applyRestore } from './applyRestore'
import { hashFile } from './hashFile'
import { isCodexActive } from './isCodexActive'
import { planRestore } from './planRestore'
import { readValidQuarantineManifest } from './readValidQuarantineManifest'
import type { QuarantineRestoreResult } from './types/QuarantineRestoreResult'
import type { RestoreQuarantineOptions } from './types/RestoreQuarantineOptions'

export const restoreQuarantine = async (
  options: RestoreQuarantineOptions,
): Promise<QuarantineRestoreResult> => {
  const activity = await isCodexActive(options.codexDir, options.processTable)
  if (activity.active)
    return { status: 'blocked', entries: [], reasons: activity.reasons }
  const manifest = await readValidQuarantineManifest(options.snapshotDir)
  if (manifest === undefined) {
    return {
      status: 'invalid',
      entries: [],
      reasons: ['quarantine manifest is invalid'],
    }
  }
  const plan = await planRestore(
    manifest.entries.map((entry) => ({
      name: entry.originalRelativePath,
      storedPath: join(options.snapshotDir, entry.destinationRelativePath),
      originalPath: join(options.codexDir, entry.originalRelativePath),
      sha256: entry.sha256,
      mode: entry.mode,
    })),
  )
  if (plan.collisions.length > 0)
    return { status: 'collision', entries: [], reasons: plan.collisions }
  const verificationErrors: string[] = []
  for (const { name, storedPath, sha256 } of plan.pending) {
    try {
      if ((await hashFile(storedPath)) !== sha256)
        verificationErrors.push(`quarantine verification failed: ${name}`)
    } catch {
      verificationErrors.push(`quarantine file is missing: ${name}`)
    }
  }
  if (verificationErrors.length > 0) {
    return { status: 'invalid', entries: [], reasons: verificationErrors }
  }
  if (options.dryRun)
    return { status: 'planned', entries: manifest.entries, reasons: [] }

  await applyRestore(plan)
  return { status: 'restored', entries: manifest.entries, reasons: [] }
}
