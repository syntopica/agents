import { access } from 'node:fs/promises'
import { deduplicatePlannedLinks } from './deduplicatePlannedLinks'
import { expandPlannedLink } from './expandPlannedLink'
import { isSkillFannedOut } from './isSkillFannedOut'
import { planLinks } from './planLinks'
import type { CurationManifest } from './types/CurationManifest'
import type { PlannedLink } from './types/PlannedLink'
import type { SkillTarget } from './types/SkillTarget'

/** Every skill the entries give a target, and the entries with no directory. */
export const planLibraryLinks = async (
  manifest: CurationManifest,
  skillsRoot: string,
  target: SkillTarget,
  entryKeys: string[],
) => {
  const planned = await Promise.all(
    planLinks(skillsRoot, entryKeys).map(expandPlannedLink),
  )
  const links: PlannedLink[] = []
  const missing: string[] = []
  for (const link of deduplicatePlannedLinks(planned.flat())) {
    if (!isSkillFannedOut(manifest, link.entryKey, target)) continue
    const exists = await access(link.target).then(
      () => true,
      () => false,
    )
    if (exists) links.push(link)
    else missing.push(`${link.entryKey} has no directory at ${link.target}`)
  }

  return { links, missing }
}
