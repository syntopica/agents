import { promises as fs } from 'node:fs'
import path from 'node:path'
import { LOCAL_FILE_PATTERN } from '../constants/LOCAL_FILE_PATTERN'

export const copyDirRecursive = async (src: string, dest: string) => {
  await fs.mkdir(dest, { recursive: true })
  const entries = await fs.readdir(src, { withFileTypes: true })

  for (const entry of entries) {
    if (LOCAL_FILE_PATTERN.test(entry.name)) continue
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath)
      continue
    }

    await fs.copyFile(srcPath, destPath)
  }
}
