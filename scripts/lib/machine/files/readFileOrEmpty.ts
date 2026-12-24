import { readFile } from 'node:fs/promises'
import { isMissingFileError } from './isMissingFileError'

/**
 * A missing file reads as empty. A file that exists and cannot be read throws:
 * the callers write the file back, so reading it as empty would erase it.
 */
export const readFileOrEmpty = async (path: string) => {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (!isMissingFileError(error)) throw error
    return ''
  }
}
