import { dirname, join } from 'node:path'
import { applyRestore } from './applyRestore'
import { isCodexActive } from './isCodexActive'
import { planRestore } from './planRestore'
import { readSessionArchiveManifest } from './readSessionArchiveManifest'
import type { RestoreSessionArchiveOptions } from './types/RestoreSessionArchiveOptions'
import type { SessionArchiveResult } from './types/SessionArchiveResult'
import { verifySessionArchive } from './verifySessionArchive'

export const restoreSessionArchive = async (
  options: RestoreSessionArchiveOptions,
): Promise<SessionArchiveResult> => {
  const activity = await isCodexActive(
    dirname(options.sessionsDir),
    options.processTable,
  )
  if (activity.active) {
    return {
      status: 'blocked',
      runDir: options.runDir,
      entries: [],
      reasons: activity.reasons,
    }
  }
  const manifest = await readSessionArchiveManifest(options.runDir)
  if (manifest === undefined) {
    return {
      status: 'invalid',
      runDir: options.runDir,
      entries: [],
      reasons: ['archive manifest is missing or invalid'],
    }
  }
  const plan = await planRestore(
    manifest.entries.map((entry) => ({
      name: entry.relativePath,
      storedPath: join(options.runDir, entry.relativePath),
      originalPath: join(options.sessionsDir, entry.relativePath),
      sha256: entry.sha256,
      mode: entry.mode,
    })),
  )
  if (plan.collisions.length > 0) {
    return {
      status: 'collision',
      runDir: options.runDir,
      entries: [],
      reasons: plan.collisions,
    }
  }
  const pending = new Set(plan.pending.map(({ name }) => name))
  const verificationErrors = await verifySessionArchive(options.runDir, {
    ...manifest,
    entries: manifest.entries.filter(({ relativePath }) =>
      pending.has(relativePath),
    ),
  })
  if (verificationErrors.length > 0) {
    return {
      status: 'invalid',
      runDir: options.runDir,
      entries: [],
      reasons: verificationErrors,
    }
  }
  if (options.dryRun) {
    return {
      status: 'planned',
      runDir: options.runDir,
      entries: manifest.entries,
      reasons: [],
    }
  }

  await applyRestore(plan)
  return {
    status: 'restored',
    runDir: options.runDir,
    entries: manifest.entries,
    reasons: [],
  }
}
