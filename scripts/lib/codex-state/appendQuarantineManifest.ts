import { join } from 'node:path'
import { writeFileAtomically } from '../machine/files/writeFileAtomically'
import { readQuarantineManifest } from './readQuarantineManifest'
import type { QuarantineEntry } from './types/QuarantineEntry'
import type { QuarantineManifest } from './types/QuarantineManifest'

export const appendQuarantineManifest = async (
  snapshotDir: string,
  entry: QuarantineEntry,
): Promise<void> => {
  const path = join(snapshotDir, 'quarantine-manifest.json')
  const current = await readQuarantineManifest(path)
  const manifest: QuarantineManifest = {
    version: 1,
    entries: [...current.entries, entry],
  }
  await writeFileAtomically(path, `${JSON.stringify(manifest, null, 2)}\n`)
}
