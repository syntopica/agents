import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pathExists } from '../lib/link/operations/pathExists'

/**
 * Compiles into a staging directory and swaps it in only when every step has
 * passed: clients link to `dist`, so a failed build must not empty it.
 */
export const buildDist = async (
  distDir: string,
  compile: (stagingDir: string) => void,
) => {
  // Beside `dist`, because a rename cannot cross file systems.
  const cache = join(dirname(distDir), 'node_modules', '.cache')
  await mkdir(cache, { recursive: true })
  const work = await mkdtemp(join(cache, 'dist-'))
  const staging = join(work, 'dist')
  const previous = join(work, 'previous')

  try {
    await mkdir(staging)
    compile(staging)
    const replaces = await pathExists(distDir)
    if (replaces) await rename(distDir, previous)
    try {
      await rename(staging, distDir)
    } catch (error) {
      if (replaces) await rename(previous, distDir)
      throw error
    }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
