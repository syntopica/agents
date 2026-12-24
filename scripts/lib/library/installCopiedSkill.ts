import { cp, lstat, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { COPY_MARKER_FILE } from './constants/COPY_MARKER_FILE'
import { readCopyMarker } from './readCopyMarker'
import type { CopyMarker } from './types/CopyMarker'
import type { LinkOutcome } from './types/LinkOutcome'
import type { PlannedLink } from './types/PlannedLink'
import type { SkillTarget } from './types/SkillTarget'

/**
 * Copies a compiled skill to a client. Only a directory that carries this
 * tool's marker for the same target is replaced; anything else is left alone
 * and reported, so a skill written by hand or by another tool is never lost.
 */
export const installCopiedSkill = async (
  link: PlannedLink,
  linkDir: string,
  target: SkillTarget,
  dryRun: boolean,
): Promise<LinkOutcome> => {
  const destination = join(linkDir, link.name)
  const existing = await lstat(destination).catch(() => undefined)
  if (existing !== undefined) {
    const marker = existing.isDirectory()
      ? await readCopyMarker(destination)
      : undefined
    if (marker?.target !== target) {
      return {
        kind: 'foreign',
        message: `${link.name} was not written by library:link; move it away to install the library copy`,
      }
    }
  }

  if (!dryRun) {
    const marker: CopyMarker = { target, entryKey: link.entryKey }
    await rm(destination, { recursive: true, force: true })
    await mkdir(destination, { recursive: true })
    // Before the copy, so an interrupted one is still ours to repair.
    await writeFile(
      join(destination, COPY_MARKER_FILE),
      `${JSON.stringify(marker)}\n`,
    )
    await cp(link.target, destination, { recursive: true })
  }

  return { kind: 'created' }
}
