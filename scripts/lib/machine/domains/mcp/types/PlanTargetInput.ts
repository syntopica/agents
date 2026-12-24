import type { McpTarget } from './McpTarget'
import type { RenderedTarget } from './RenderedTarget'

export interface PlanTargetInput {
  target: McpTarget
  rendered: RenderedTarget
  actual: Record<string, unknown>
  ownedNames: string[]
}
