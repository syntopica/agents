import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { restorePath } from './restorePath'
import type { SnapshotEntry } from './SnapshotEntry'
import type { RestoreSnapshotInput } from './types/RestoreSnapshotInput'

export const restoreSnapshot = async ({ runDir }: RestoreSnapshotInput) => {
  const raw = await readFile(join(runDir, 'manifest.json'), 'utf8')
  const entries = (JSON.parse(raw) as SnapshotEntry[]).map((entry) => ({
    entry,
    copy: join(runDir, 'files', entry.encoded),
  }))

  // Every copy has to be there before the first live file is removed.
  for (const { entry, copy } of entries) {
    if (entry.existed) await access(copy)
  }
  for (const { entry, copy } of entries) {
    await restorePath(entry, copy)
  }

  return entries.map(({ entry }) => entry.path)
}
