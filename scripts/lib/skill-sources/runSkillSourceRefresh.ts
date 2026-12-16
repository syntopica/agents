import { describeSkillSourceDiffStat } from './describeSkillSourceDiffStat'
import { refreshSkillSourceManifest } from './refreshSkillSourceManifest'
import { resolveSkillSourceHead } from './resolveSkillSourceHead'

/**
 * `skills:bootstrap --refresh`: repins every source to upstream HEAD and
 * prints what each repin pulls in. Returns false when it failed, so that
 * nothing is applied after it.
 */
export const runSkillSourceRefresh = async (
  manifestPath: string,
): Promise<boolean> => {
  try {
    const changes = await refreshSkillSourceManifest(
      manifestPath,
      resolveSkillSourceHead,
      (repin) => describeSkillSourceDiffStat(repin),
    )
    console.error(
      changes.length === 0
        ? 'refresh: every source is already at upstream HEAD'
        : [...changes, `refresh: repinned in ${manifestPath}`].join('\n'),
    )
    return true
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    return false
  }
}
