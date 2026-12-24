import { promises as fs } from 'node:fs'
import { createRunId } from '../../machine/runs/createRunId'
import { ensureParentDirectory } from './ensureParentDirectory'
import type { LinkOneWithBackupInput } from './types/LinkOneWithBackupInput'

export const linkOneWithBackup = async ({
  source,
  target,
}: LinkOneWithBackupInput) => {
  await ensureParentDirectory(target)
  await fs.access(source)

  const existing = await fs.lstat(target).catch(() => null)

  let backupPath: string | null = null
  if (existing && !existing.isSymbolicLink()) {
    // A name of its own, so a second run cannot replace the first backup.
    backupPath = `${target}.bak-${createRunId(new Date(), Math.random)}`
    await fs.rename(target, backupPath)
  } else {
    await fs.rm(target, { recursive: true, force: true })
  }

  await fs.symlink(source, target)

  return {
    target,
    source,
    status: 'linked',
    backupPath,
  }
}
