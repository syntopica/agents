import type { McpManifest } from '../../types/McpManifest'

export interface PlanForClaudeInput {
  manifest: McpManifest
  actual?: Record<string, unknown>
  ownedNames?: string[]
}
