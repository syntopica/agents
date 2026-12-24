import { rm } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { readExistingJson } from '../../files/readExistingJson'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { backUpEditedCopy } from './backUpEditedCopy'
import { digestPath } from './digestPath'

/**
 * Removes from `dir` the copies an earlier run recorded and this one no longer
 * makes. What is not on record came from somewhere else and stays; a recorded
 * copy that was edited is backed up first.
 */
export const removeRetiredCopies = async (
  dir: string,
  current: string[],
  stateDir: string,
): Promise<string[]> => {
  const digestsPath = join(stateDir, 'copied.json')
  const digests = await readExistingJson(digestsPath)
  const kept = new Set(current)
  const retired = Object.keys(digests).filter(
    (path) => path.startsWith(`${dir}${sep}`) && !kept.has(path),
  )
  if (retired.length === 0) return []

  for (const path of retired) {
    const found = await digestPath(path)
    if (found !== undefined && found !== digests[path])
      await backUpEditedCopy(path, stateDir)
    await rm(path, { recursive: true, force: true })
  }

  const remaining = Object.fromEntries(
    Object.entries(digests).filter(([path]) => !retired.includes(path)),
  )
  await writeFileAtomically(
    digestsPath,
    `${JSON.stringify(remaining, null, 2)}\n`,
  )
  return retired.map((path) => relative(dir, path))
}
