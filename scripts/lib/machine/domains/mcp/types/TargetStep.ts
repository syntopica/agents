import type { McpChange } from './McpChange'
import type { TargetStepInput } from './TargetStepInput'

export type TargetStep = (input: TargetStepInput) => Promise<McpChange[]>
