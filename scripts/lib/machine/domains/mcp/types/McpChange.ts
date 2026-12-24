import type { McpTarget } from './McpTarget'

export interface McpChange {
  target: McpTarget
  name: string
  /** `protect` is about the config file: others can read the secrets in it. */
  operation: 'add' | 'update' | 'remove' | 'protect'
}
