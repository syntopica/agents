import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'

/** Runs one real entry point with only the search path and `env`. */
export const runCommandWithEnv = (
  env: Record<string, string>,
  bin: string,
  ...args: string[]
) =>
  spawnSync(
    process.execPath,
    ['--import', 'tsx', join(ROOT, 'scripts', 'bin', bin), ...args],
    {
      cwd: ROOT,
      encoding: 'utf8',
      env: { PATH: process.env['PATH'], ...env },
    },
  )
