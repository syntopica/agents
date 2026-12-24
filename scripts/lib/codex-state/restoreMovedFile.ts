import { chmod, copyFile, link, mkdir, rm, unlink } from 'node:fs/promises'
import { dirname } from 'node:path'
import { hashFile } from './hashFile'
import type { MovedFile } from './types/MovedFile'

/** The file appears whole or not at all, and never over one that exists. */
export const restoreMovedFile = async (file: MovedFile): Promise<void> => {
  const partial = `${file.originalPath}.partial`
  await mkdir(dirname(file.originalPath), { recursive: true })
  try {
    await copyFile(file.storedPath, partial)
    await chmod(partial, file.mode)
    if ((await hashFile(partial)) !== file.sha256)
      throw new Error(`restore copy verification failed: ${file.name}`)
    await link(partial, file.originalPath)
  } finally {
    await rm(partial, { force: true })
  }
  await unlink(file.storedPath)
}
