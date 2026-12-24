import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'

/** Like `runCommandInHome`, for a test that acts meanwhile; gives the exit code. */
export const startCommandInHome = async (
  home: string,
  bin: string,
  ...args: string[]
) => {
  const child = spawn(
    process.execPath,
    ['--import', 'tsx', join(ROOT, 'scripts', 'bin', bin), ...args],
    {
      cwd: ROOT,
      stdio: 'ignore',
      env: { PATH: process.env['PATH'], HOME: home },
    },
  )
  const [status] = (await once(child, 'close')) as [number | null]
  return status
}
