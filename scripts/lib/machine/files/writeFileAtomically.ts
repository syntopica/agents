import { randomUUID } from 'node:crypto'
import { chmod, mkdir, open, rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { resolveWriteTarget } from './resolveWriteTarget'

/**
 * Replaces a file in one step, so an interrupted run leaves the old contents
 * and never half of the new ones. A linked file is replaced where the link
 * points, and an existing file keeps the part of its mode that `allowedMode`
 * lets through; a new one is private.
 */
export const writeFileAtomically = async (
  path: string,
  contents: string,
  allowedMode = 0o777,
) => {
  const { target, mode } = await resolveWriteTarget(path)
  await mkdir(dirname(target), { recursive: true })
  const temporary = join(dirname(target), `.${randomUUID()}.machine.tmp`)

  try {
    const handle = await open(temporary, 'wx', 0o600)
    try {
      await handle.writeFile(contents, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await chmod(temporary, mode & allowedMode)
    await rename(temporary, target)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}
