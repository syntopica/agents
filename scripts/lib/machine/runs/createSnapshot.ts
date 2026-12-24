import { chmod, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { SnapshotEntry } from './SnapshotEntry'
import { snapshotPath } from './snapshotPath'
import type { CreateSnapshotInput } from './types/CreateSnapshotInput'

export const createSnapshot = async ({
  runDir,
  files,
}: CreateSnapshotInput) => {
  // The copies can hold resolved secrets, whatever the umask of this shell is.
  await mkdir(join(runDir, 'files'), { recursive: true, mode: 0o700 })
  await chmod(dirname(runDir), 0o700)
  await chmod(runDir, 0o700)
  const entries: SnapshotEntry[] = []

  for (const [index, path] of files.entries()) {
    const encoded = `${String(index)}-${path.replaceAll('/', '_')}`
    const entry = await snapshotPath(path, join(runDir, 'files', encoded))
    entries.push({ encoded, path, ...entry })
  }

  await writeFile(
    join(runDir, 'manifest.json'),
    `${JSON.stringify(entries, null, 2)}\n`,
    { mode: 0o600 },
  )
}
