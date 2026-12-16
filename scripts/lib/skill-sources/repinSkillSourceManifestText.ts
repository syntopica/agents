import { isDeepStrictEqual } from 'node:util'
import type { SkillSourceManifest } from './types/SkillSourceManifest'
import type { SkillSourceRepin } from './types/SkillSourceRepin'

/**
 * Moves the pins of the given sources in the manifest text and keeps every
 * other byte, so the instance diff shows only the pins. Pins are matched by
 * the position of their source, since two sources can share a commit.
 */
export const repinSkillSourceManifestText = (
  text: string,
  repins: SkillSourceRepin[],
): string => {
  const commits = new Map(repins.map((repin) => [repin.id, repin.toCommit]))
  const manifest = JSON.parse(text) as SkillSourceManifest
  const sources = manifest.sources.map((source) => ({
    ...source,
    resolvedCommit: commits.get(source.id) ?? source.resolvedCommit,
  }))
  let index = 0
  const repinned = text.replace(
    /("resolvedCommit"\s*:\s*")[a-f0-9]{40}"/g,
    (match, key: string) => {
      const commit = sources.at(index++)?.resolvedCommit
      return commit === undefined ? match : `${key}${commit}"`
    },
  )
  if (!isDeepStrictEqual(JSON.parse(repinned), { ...manifest, sources }))
    throw new Error('the manifest text does not hold one pin per source')
  return repinned
}
