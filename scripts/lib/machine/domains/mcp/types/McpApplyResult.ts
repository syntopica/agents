import type { McpChange } from './McpChange'
import type { McpTarget } from './McpTarget'

export interface McpApplyResult {
  owned: Record<McpTarget, string[]>
  changes: McpChange[]
  missing: string[]
  failures: string[]
}
