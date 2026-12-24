import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { readExistingJson } from '../../files/readExistingJson'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { backUpEditedCopy } from './backUpEditedCopy'
import { digestPath } from './digestPath'

/**
 * Removes copies and their records. One that differs from what was recorded,
 * or that no run recorded, is backed up first.
 */
export const removeCopies = async (
  paths: string[],
  stateDir: string,
): Promise<string[]> => {
  if (paths.length === 0) return []
  const digestsPath = join(stateDir, 'copied.json')
  const digests = await readExistingJson(digestsPath)

  const removed: string[] = []
  for (const path of paths) {
    const found = await digestPath(path)
    if (found === undefined && digests[path] === undefined) continue
    if (found !== undefined && found !== digests[path])
      await backUpEditedCopy(path, stateDir)
    await rm(path, { recursive: true, force: true })
    removed.push(path)
  }
  if (removed.length === 0) return []

  const remaining = Object.fromEntries(
    Object.entries(digests).filter(([path]) => !removed.includes(path)),
  )
  await writeFileAtomically(
    digestsPath,
    `${JSON.stringify(remaining, null, 2)}\n`,
  )
  return removed
}
