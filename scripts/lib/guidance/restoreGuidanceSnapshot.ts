import { chmod, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { sha256Text } from './sha256Text'
import type { RestoreGuidanceSnapshotRaw } from './types/RestoreGuidanceSnapshotRaw'
import { writeGuidanceAtomically } from './writeGuidanceAtomically'

export const restoreGuidanceSnapshot = async (
  snapshotDir: string,
  expectedTargets: Record<string, string>,
): Promise<void> => {
  const raw = JSON.parse(
    await readFile(join(snapshotDir, 'manifest.json'), 'utf8'),
  ) as RestoreGuidanceSnapshotRaw
  if (raw.version !== 1 || !Array.isArray(raw.entries))
    throw new Error('guidance snapshot manifest is invalid')
  // Every entry is checked before the first live file changes.
  const writes: (() => Promise<void>)[] = []
  for (const entry of raw.entries) {
    if (typeof entry !== 'object' || entry === null)
      throw new Error('guidance snapshot entry is invalid')
    const value = entry as Record<string, unknown>
    if (
      typeof value['target'] !== 'string' ||
      typeof value['storage'] !== 'string' ||
      typeof value['existed'] !== 'boolean' ||
      typeof value['key'] !== 'string' ||
      expectedTargets[value['key']] !== value['target']
    )
      throw new Error('guidance snapshot entry is invalid')
    const target = value['target']
    if (!value['existed']) {
      writes.push(() => rm(target, { force: true }))
      continue
    }
    if (
      typeof value['sha256'] !== 'string' ||
      typeof value['mode'] !== 'number'
    )
      throw new Error('guidance snapshot entry is invalid')
    const content = await readFile(
      join(snapshotDir, 'files', value['storage']),
      'utf8',
    )
    const { sha256, mode } = value
    if (sha256Text(content) !== sha256)
      throw new Error('guidance snapshot hash mismatch')
    writes.push(async () => {
      await writeGuidanceAtomically(target, content)
      await chmod(target, mode)
      if (sha256Text(await readFile(target, 'utf8')) !== sha256)
        throw new Error('guidance restore target hash mismatch')
    })
  }
  for (const write of writes) await write()
}
