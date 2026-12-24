import type { McpTarget } from './McpTarget'
import type { WriteTargetInput } from './WriteTargetInput'

export interface TargetStepInput extends WriteTargetInput {
  target: McpTarget
}
