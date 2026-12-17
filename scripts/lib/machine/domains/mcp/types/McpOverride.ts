import type { McpValue } from './McpValue'

export interface McpOverride {
  args_append?: string[]
  env?: Record<string, McpValue>
  /** Claude Code only: command that prints the auth headers at connect time. */
  headers_helper?: string
}
