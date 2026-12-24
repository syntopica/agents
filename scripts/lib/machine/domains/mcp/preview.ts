import { convergeTargets } from './convergeTargets'
import { planInstalledTarget } from './planInstalledTarget'
import type { ApplyInput } from './types/ApplyInput'

/** What `apply` would change, found the same way and without a write. */
export const preview = async (input: ApplyInput) =>
  convergeTargets(input, planInstalledTarget)
