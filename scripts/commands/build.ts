import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROOT } from '../constants/ROOT'
import { buildDist } from './buildDist'
import { BUILD_STEPS } from './constants/BUILD_STEPS'

export const main = async () => {
  await buildDist(join(ROOT, 'dist'), (stagingDir) => {
    for (const step of BUILD_STEPS) {
      const { status } = spawnSync(
        process.execPath,
        [
          '--import',
          import.meta.resolve('tsx'),
          fileURLToPath(new URL(`../bin/${step}`, import.meta.url)),
        ],
        {
          stdio: 'inherit',
          env: { ...process.env, AGENTS_DIST_DIR: stagingDir },
        },
      )
      if (status !== 0)
        throw new Error(`${step} failed; dist was left as it was`)
    }
  })
  console.log('Every step passed; the new build is in dist.')
}
