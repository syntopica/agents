import { promises as fs } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { isSkillCurationKey } from './isSkillCurationKey'
import { resolveSkillPath } from './resolveSkillPath'
import type { PruneParkedLinksInput } from './types/PruneParkedLinksInput'

/**
 * Removes the symlinks left behind by an entry that is parked or whose targets
 * no longer name this one. A path is touched only when it is a symlink that
 * points at such an entry's library directory or inside it, and is not a link
 * this run is about to make; real files, directories and links pointing
 * anywhere else are never removed.
 */
export const pruneParkedLinks = async ({
  manifest,
  target,
  skillsRoot,
  linkDir,
  keep,
  dryRun,
}: PruneParkedLinksInput): Promise<string[]> => {
  const parked = Object.entries(manifest.entries)
    .filter(
      ([key, entry]) =>
        isSkillCurationKey(key) &&
        (entry.state === 'parked' || entry.targets?.includes(target) === false),
    )
    .map(([key]) => resolve(resolveSkillPath(skillsRoot, key)))
  const kept = new Set(keep.map((path) => resolve(path)))
  const names = await fs.readdir(linkDir).catch(() => [] as string[])
  const removed: string[] = []

  for (const name of names) {
    const linkPath = join(linkDir, name)
    const stat = await fs.lstat(linkPath).catch(() => undefined)
    if (stat?.isSymbolicLink() !== true) continue

    const raw = await fs.readlink(linkPath)
    const linked = resolve(linkDir, raw)
    const inParked = parked.some(
      (dir) => linked === dir || linked.startsWith(dir + sep),
    )
    if (!inParked || kept.has(linked)) continue

    if (!dryRun) await fs.unlink(linkPath)
    removed.push(name)
  }

  return removed
}
