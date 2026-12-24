import { applyTarget } from './applyTarget'
import { convergeTargets } from './convergeTargets'
import type { ApplyInput } from './types/ApplyInput'

export const apply = async (input: ApplyInput) =>
  convergeTargets(input, applyTarget)
