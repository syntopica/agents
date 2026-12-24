import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { UndoUnitWriteInput } from './types/UndoUnitWriteInput'

/**
 * Puts back what was there before a unit that did not load. Drift is judged by
 * file contents, so leaving the new file would read as converged for ever.
 */
export const undoUnitWrite = async ({
  directory,
  file,
  state,
}: UndoUnitWriteInput): Promise<void> => {
  const path = join(directory, file)
  const previous = state[file]

  if (previous === undefined) {
    await rm(path, { force: true })
  } else {
    await writeFile(path, previous)
  }
}
