import { lstat, realpath, stat } from 'node:fs/promises'
import { isMissingFileError } from '../files/isMissingFileError'

/**
 * The files behind the linked ones. A write goes through a link, so a snapshot
 * that keeps only the link cannot undo it.
 */
export const resolveLinkedFiles = async (
  paths: string[],
): Promise<string[]> => {
  const targets = await Promise.all(
    paths.map(async (path) => {
      try {
        if (!(await lstat(path)).isSymbolicLink()) return undefined
        const target = await realpath(path)
        return (await stat(target)).isFile() ? target : undefined
      } catch (error) {
        if (isMissingFileError(error)) return undefined
        throw error
      }
    }),
  )

  return targets.filter((target) => target !== undefined)
}
