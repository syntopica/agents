import {
  chmod,
  copyFile,
  cp,
  lstat,
  readlink,
  writeFile,
} from 'node:fs/promises'
import { isMissingFileError } from '../files/isMissingFileError'
import type { SnapshotEntry } from './SnapshotEntry'

/**
 * Copies one path into the run. Only a path that is not there is recorded as
 * absent, because a rollback deletes what the snapshot says did not exist.
 */
export const snapshotPath = async (
  path: string,
  copy: string,
): Promise<Omit<SnapshotEntry, 'encoded' | 'path'>> => {
  let stat

  try {
    stat = await lstat(path)
  } catch (error) {
    if (isMissingFileError(error)) return { existed: false }
    throw error
  }

  if (stat.isSymbolicLink()) {
    await writeFile(copy, await readlink(path), { mode: 0o600 })
    return { existed: true, kind: 'symlink' }
  }
  if (stat.isDirectory()) {
    await cp(path, copy, { recursive: true, verbatimSymlinks: true })
    return { existed: true, kind: 'directory' }
  }
  if (stat.isFile()) {
    await copyFile(path, copy)
    await chmod(copy, 0o600)
    return { existed: true, kind: 'file', mode: stat.mode & 0o777 }
  }

  throw new Error(`${path} is not a file, a directory or a link`)
}
