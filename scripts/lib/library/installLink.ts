import { lstat, mkdir, readlink, rm, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { isLinkInto } from './isLinkInto'
import type { LinkOutcome } from './types/LinkOutcome'
import type { PlannedLink } from './types/PlannedLink'

/** Replaces a symlink only when it already points into the library. */
export const installLink = async (
  link: PlannedLink,
  linkDir: string,
  libraryDir: string,
  dryRun: boolean,
): Promise<LinkOutcome> => {
  const linkPath = join(linkDir, link.name)
  const existing = await lstat(linkPath).catch(() => undefined)

  if (existing !== undefined) {
    if (
      !existing.isSymbolicLink() ||
      !(await isLinkInto(linkPath, libraryDir))
    ) {
      return {
        kind: 'foreign',
        message: `${link.name} exists and is not a symlink into the library`,
      }
    }
    if ((await readlink(linkPath)) === link.target) return { kind: 'unchanged' }
  }

  if (!dryRun) {
    await mkdir(linkDir, { recursive: true })
    await rm(linkPath, { force: true })
    await symlink(link.target, linkPath)
  }

  return { kind: 'created' }
}
