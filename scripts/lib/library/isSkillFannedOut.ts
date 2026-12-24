import { isFannedOut } from './isFannedOut'
import type { CurationManifest } from './types/CurationManifest'

/**
 * Whether one skill reaches a target. The nearest entry decides: a skill inside
 * a bundle can have its own, and without one it follows the bundle.
 */
export const isSkillFannedOut = (
  manifest: CurationManifest,
  skillKey: string,
  target: string,
): boolean => {
  const entry = manifest.entries[skillKey]
  if (entry !== undefined) return isFannedOut(entry, target)

  const parentEnd = skillKey.lastIndexOf('/')
  return (
    parentEnd > 0 &&
    isSkillFannedOut(manifest, skillKey.slice(0, parentEnd), target)
  )
}
