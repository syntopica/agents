import { stat } from 'node:fs/promises'
import { relative } from 'node:path'
import { listRolloutFiles } from '../library/learning/listRolloutFiles'
import { parseRolloutTimestamp } from './parseRolloutTimestamp'
import type { ArchivePlan } from './types/ArchivePlan'
import type { ArchivePlanEntry } from './types/ArchivePlanEntry'
import type { ArchivePolicy } from './types/ArchivePolicy'

export const planSessionArchive = async (
  sessionsDir: string,
  policy: ArchivePolicy,
): Promise<ArchivePlan> => {
  if (!Number.isFinite(policy.retentionDays) || policy.retentionDays < 0) {
    throw new Error('retentionDays must be a non-negative number')
  }
  const cutoff = policy.now.getTime() - policy.retentionDays * 86_400_000
  const entries: ArchivePlanEntry[] = []
  const skippedMalformed: string[] = []
  const rolloutPaths = (await listRolloutFiles(sessionsDir)).toSorted(
    (left, right) => left.localeCompare(right),
  )

  for (const sourcePath of rolloutPaths) {
    const relativePath = relative(sessionsDir, sourcePath)
    const timestamp = parseRolloutTimestamp(relativePath)
    if (timestamp === undefined) {
      skippedMalformed.push(relativePath)
      continue
    }
    const { size, mtime } = await stat(sourcePath)
    // The name carries the start; a resumed session is as recent as its file.
    const lastUsed = mtime > timestamp ? mtime : timestamp
    const currentMonth =
      lastUsed.getUTCFullYear() === policy.now.getUTCFullYear() &&
      lastUsed.getUTCMonth() === policy.now.getUTCMonth()
    if (currentMonth || lastUsed.getTime() >= cutoff) continue
    entries.push({
      sourcePath,
      relativePath,
      bytes: size,
      timestamp: timestamp.toISOString(),
    })
  }

  return {
    sessionsDir,
    entries,
    totalBytes: entries.reduce((total, entry) => total + entry.bytes, 0),
    skippedMalformed,
  }
}
