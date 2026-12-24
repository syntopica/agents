import { stat } from 'node:fs/promises'
import { isBrokenZstdError } from './isBrokenZstdError'
import { readRolloutHeader } from './readRolloutHeader'
import type { InspectedRollout } from './types/InspectedRollout'

/** A session this process cannot read is `unread`: nothing says it is broken. */
export const inspectRollout = async (
  path: string,
): Promise<InspectedRollout> => {
  let bytes = 0
  try {
    bytes = (await stat(path)).size
    return { bytes, finding: await readRolloutHeader(path) }
  } catch (error) {
    return {
      bytes,
      finding: isBrokenZstdError(error)
        ? { path, status: 'malformed', summary: 'session is not valid zstd' }
        : { path, status: 'unread', summary: 'session could not be read' },
    }
  }
}
