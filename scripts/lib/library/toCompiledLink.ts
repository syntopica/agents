import { join } from 'node:path'
import { resolveTargetSkillName } from './resolveTargetSkillName'
import type { PlannedLink } from './types/PlannedLink'
import type { SkillTarget } from './types/SkillTarget'

/** The same skill as its compiled form, under the name the target gives it. */
export const toCompiledLink = (
  link: PlannedLink,
  outputRoot: string,
  target: SkillTarget,
): PlannedLink => {
  const name = resolveTargetSkillName(link.logicalName, target)
  return { ...link, name, target: join(outputRoot, name) }
}
