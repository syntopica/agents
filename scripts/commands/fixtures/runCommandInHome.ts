import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'

/** Runs one real entry point against a temporary home, with nothing inherited. */
export const runCommandInHome = (
  home: string,
  bin: string,
  ...args: string[]
) =>
  spawnSync(
    process.execPath,
    ['--import', 'tsx', join(ROOT, 'scripts', 'bin', bin), ...args],
    {
      cwd: ROOT,
      encoding: 'utf8',
      env: { PATH: process.env['PATH'], HOME: home },
    },
  )
