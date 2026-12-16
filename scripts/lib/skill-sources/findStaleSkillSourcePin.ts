import { resolveSkillSourceHead } from './resolveSkillSourceHead'
import type { SkillSource } from './types/SkillSource'

/**
 * Names the first source whose pin is not upstream HEAD, so `--apply`
 * installs only the commits that were reviewed.
 */
export const findStaleSkillSourcePin = (
  sources: SkillSource[],
): string | undefined => {
  for (const source of sources) {
    const currentHead = resolveSkillSourceHead(source.source)
    if (currentHead !== source.resolvedCommit)
      return `${source.id}: resolved HEAD ${currentHead ?? 'unavailable'} does not match ${source.resolvedCommit}`
  }
  return undefined
}
