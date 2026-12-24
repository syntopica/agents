import { join } from 'node:path'
import { readExistingJson } from '../machine/files/readExistingJson'
import { COPY_MARKER_FILE } from './constants/COPY_MARKER_FILE'
import type { CopyMarker } from './types/CopyMarker'

/** Who copied a directory here; nothing when this tool did not. */
export const readCopyMarker = async (
  directory: string,
): Promise<CopyMarker | undefined> => {
  const { target, entryKey } = await readExistingJson(
    join(directory, COPY_MARKER_FILE),
  )
  return typeof target === 'string' && typeof entryKey === 'string'
    ? { target: target as CopyMarker['target'], entryKey }
    : undefined
}
