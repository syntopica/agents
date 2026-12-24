import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'

/** Runs one real entry point as if a temporary directory were the checkout and its `home` the user's. */
export const runCommandInCheckout = (checkout: string, bin: string) =>
  spawnSync(
    process.execPath,
    ['--import', import.meta.resolve('tsx'), join(ROOT, 'scripts', 'bin', bin)],
    {
      cwd: checkout,
      encoding: 'utf8',
      env: { PATH: process.env['PATH'], HOME: join(checkout, 'home') },
    },
  )
