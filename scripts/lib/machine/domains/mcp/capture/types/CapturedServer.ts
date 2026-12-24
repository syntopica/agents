import type { McpCaptureRefusal } from '../../types/McpCaptureRefusal'
import type { McpServer } from '../../types/McpServer'

export interface CapturedServer {
  server: McpServer
  refused: McpCaptureRefusal[]
}
