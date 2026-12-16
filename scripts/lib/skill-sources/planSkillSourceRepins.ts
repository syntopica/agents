import { hasReviewedSecurityExceptions } from './hasReviewedSecurityExceptions'
import type { SkillSource } from './types/SkillSource'
import type { SkillSourceRepin } from './types/SkillSourceRepin'

/**
 * Lists the sources whose pin is behind upstream HEAD. It throws instead of
 * skipping a source, because `--apply` refuses every source while one pin is
 * stale. A source with reviewed security exceptions is installed with
 * `--force`, and the review covered the old commit only, so a person repins it.
 */
export const planSkillSourceRepins = (
  sources: SkillSource[],
  resolveHead: (source: string) => string | undefined,
): SkillSourceRepin[] =>
  sources.flatMap((source) => {
    const head = resolveHead(source.source)
    if (head === undefined)
      throw new Error(
        `${source.id}: upstream HEAD of ${source.source} is unavailable`,
      )
    if (head === source.resolvedCommit) return []
    if (hasReviewedSecurityExceptions(source))
      throw new Error(
        `${source.id}: security exceptions were reviewed at ${source.resolvedCommit}; review them at ${head} and repin by hand`,
      )
    return [
      {
        id: source.id,
        source: source.source,
        fromCommit: source.resolvedCommit,
        toCommit: head,
      },
    ]
  })
