import { createHash } from 'node:crypto'
import { lstat, readdir, readFile, readlink } from 'node:fs/promises'
import { join } from 'node:path'
import { isMissingFileError } from '../../files/isMissingFileError'

/** One digest for a file, a link or a whole directory; none when it is absent. */
export const digestPath = async (path: string): Promise<string | undefined> => {
  let stat
  try {
    stat = await lstat(path)
  } catch (error) {
    if (isMissingFileError(error)) return undefined
    throw error
  }

  const hash = createHash('sha256')
  if (stat.isSymbolicLink()) hash.update(`link\0${await readlink(path)}`)
  else if (stat.isDirectory()) {
    hash.update('directory\0')
    const names = await readdir(path)
    for (const name of names.toSorted((a, b) => a.localeCompare(b))) {
      hash.update(`${name}\0${(await digestPath(join(path, name))) ?? ''}\0`)
    }
  } else hash.update('file\0').update(await readFile(path))

  return hash.digest('hex')
}
