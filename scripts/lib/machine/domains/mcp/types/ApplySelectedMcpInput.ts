import type { McpApplyResult } from './McpApplyResult'

export interface ApplySelectedMcpInput {
  selected: boolean
  owned: McpApplyResult['owned']
  run: () => Promise<McpApplyResult>
}
