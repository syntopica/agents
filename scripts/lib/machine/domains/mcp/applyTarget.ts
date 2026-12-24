import { planInstalledTarget } from './planInstalledTarget'
import type { TargetStep } from './types/TargetStep'
import { writeTarget } from './writeTarget'

/** Writes one client config, and only when something in it has to change. */
export const applyTarget: TargetStep = async (input) => {
  const changes = await planInstalledTarget(input)
  if (changes.length > 0) await writeTarget(input)

  return changes
}
