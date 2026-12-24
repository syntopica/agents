import { readFile } from 'node:fs/promises'
import type { QuarantineManifest } from './types/QuarantineManifest'

export const readQuarantineManifest = async (
  path: string,
): Promise<QuarantineManifest> => {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as QuarantineManifest
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
      throw new Error('quarantine manifest is not readable', { cause: error })
    return { version: 1, entries: [] }
  }
}
