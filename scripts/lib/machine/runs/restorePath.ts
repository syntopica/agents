import {
  chmod,
  copyFile,
  cp,
  mkdir,
  readFile,
  rm,
  symlink,
} from 'node:fs/promises'
import { dirname } from 'node:path'
import type { SnapshotEntry } from './SnapshotEntry'

export const restorePath = async (entry: SnapshotEntry, copy: string) => {
  await rm(entry.path, { recursive: true, force: true })
  if (!entry.existed) return

  await mkdir(dirname(entry.path), { recursive: true })

  if (entry.kind === 'directory') {
    await cp(copy, entry.path, { recursive: true, verbatimSymlinks: true })
  } else if (entry.kind === 'symlink') {
    await symlink(await readFile(copy, 'utf8'), entry.path)
  } else {
    await copyFile(copy, entry.path)
    await chmod(entry.path, entry.mode ?? 0o600)
  }
}
