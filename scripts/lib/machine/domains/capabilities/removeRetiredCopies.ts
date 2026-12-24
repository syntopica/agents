import { join, relative, sep } from 'node:path'
import { readExistingJson } from '../../files/readExistingJson'
import { removeCopies } from './removeCopies'

/**
 * Removes from `dir` the copies an earlier run recorded and this one no longer
 * makes. What is not on record came from somewhere else and stays.
 */
export const removeRetiredCopies = async (
  dir: string,
  current: string[],
  stateDir: string,
): Promise<string[]> => {
  const digests = await readExistingJson(join(stateDir, 'copied.json'))
  const kept = new Set(current)
  const removed = await removeCopies(
    Object.keys(digests).filter(
      (path) => path.startsWith(`${dir}${sep}`) && !kept.has(path),
    ),
    stateDir,
  )
  return removed.map((path) => relative(dir, path))
}
