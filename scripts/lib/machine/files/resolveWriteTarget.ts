import { realpath, stat } from 'node:fs/promises'
import { isMissingFileError } from './isMissingFileError'
import type { WriteTarget } from './types/WriteTarget'

/** The real file behind a path, with the mode a rewrite has to keep. */
export const resolveWriteTarget = async (
  path: string,
): Promise<WriteTarget> => {
  try {
    const target = await realpath(path)
    return { target, mode: (await stat(target)).mode & 0o777 }
  } catch (error) {
    if (!isMissingFileError(error)) throw error
    return { target: path, mode: 0o600 }
  }
}
