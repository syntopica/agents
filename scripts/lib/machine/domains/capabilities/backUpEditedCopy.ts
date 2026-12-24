import { cp, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createRunId } from '../../runs/createRunId'

/**
 * Keeps a copy of what is about to be replaced. It goes under the state
 * directory and not beside the target, because a client loads whatever it
 * finds in its own rules and skills directories.
 */
export const backUpEditedCopy = async (target: string, stateDir: string) => {
  const backup = join(
    stateDir,
    'backups',
    createRunId(new Date(), Math.random),
    target,
  )
  await mkdir(dirname(backup), { recursive: true, mode: 0o700 })
  await cp(target, backup, { recursive: true, verbatimSymlinks: true })
  // stderr: the commands that link also print JSON.
  console.error(`${target} had changes of its own; kept them in ${backup}`)
}
