import { promises as fs } from 'node:fs'
import path from 'node:path'
import { isMissingPathError } from './isMissingPathError'

/**
 * Removes links in `curatedDir` that point into `canonicalDir` at an entry that
 * no longer exists, which is what retiring a compiled skill leaves behind.
 *
 * Only links into the canonical tree, by alias or real path, are touched: the
 * linker created them and the target is gone, so nothing of the user's is
 * lost. A target that cannot be inspected for any reason other than being
 * missing aborts the run, and a broken link pointing anywhere else is left for
 * the Codex trim to refuse loudly. A missing `curatedDir` means no client to
 * clean.
 */
export const removeDanglingNamespaceLinks = async (
  curatedDir: string,
  canonicalDir: string,
) => {
  const entries = await fs.readdir(curatedDir).catch((error: unknown) => {
    if (isMissingPathError(error)) return []
    throw error
  })
  if (entries.length === 0) return []

  // Relative targets resolve against the physical directory, as the kernel does.
  const physicalDir = await fs.realpath(curatedDir)
  const roots = [canonicalDir, await fs.realpath(canonicalDir)].map(
    (root) => `${root}${path.sep}`,
  )
  const removed: string[] = []
  for (const entry of entries) {
    const link = path.join(curatedDir, entry)
    const target = await fs.readlink(link).catch(() => undefined)
    if (target === undefined) continue
    const resolved = path.resolve(physicalDir, target)
    if (!roots.some((root) => resolved.startsWith(root))) continue
    const missing = await fs.stat(link).then(
      () => false,
      (error: unknown) => {
        if (isMissingPathError(error)) return true
        throw error
      },
    )
    if (!missing) continue
    await fs.unlink(link)
    removed.push(entry)
  }
  return removed
}
