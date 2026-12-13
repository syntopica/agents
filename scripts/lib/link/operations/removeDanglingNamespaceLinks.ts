import { promises as fs } from 'node:fs'
import path from 'node:path'

/**
 * Removes links in `curatedDir` that point into `canonicalDir` at an entry that
 * no longer exists, which is what retiring a compiled skill leaves behind.
 *
 * Only links into the canonical tree are touched: the linker created them and
 * the target is gone, so nothing of the user's is lost. A broken link pointing
 * anywhere else is left for the Codex trim to refuse loudly.
 */
export const removeDanglingNamespaceLinks = async (
  curatedDir: string,
  canonicalDir: string,
) => {
  const removed: string[] = []
  for (const entry of await fs.readdir(curatedDir)) {
    const link = path.join(curatedDir, entry)
    const target = await fs.readlink(link).catch(() => undefined)
    if (target === undefined) continue
    const resolved = path.resolve(curatedDir, target)
    if (!resolved.startsWith(`${canonicalDir}${path.sep}`)) continue
    const exists = await fs.stat(link).then(
      () => true,
      () => false,
    )
    if (exists) continue
    await fs.unlink(link)
    removed.push(entry)
  }
  return removed
}
