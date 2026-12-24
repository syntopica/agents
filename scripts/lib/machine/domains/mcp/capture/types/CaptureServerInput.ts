import type { McpServer } from '../../types/McpServer'
import type { McpState } from '../../types/McpState'
import type { McpTarget } from '../../types/McpTarget'

export interface CaptureServerInput {
  name: string
  targets: McpTarget[]
  state: McpState
  declared: McpServer | undefined
}
