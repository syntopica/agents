import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { swapDirectory } from '../lib/fs/operations/swapDirectory'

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

  try {
    await mkdir(staging)
    compile(staging)
    await swapDirectory(staging, distDir, join(work, 'previous'))
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
