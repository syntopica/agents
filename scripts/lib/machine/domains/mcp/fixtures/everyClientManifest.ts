import { MCP_TARGETS } from '../constants/MCP_TARGETS'
import type { McpManifest } from '../types/McpManifest'
import type { McpServer } from '../types/McpServer'

export const everyClientManifest = (
  server: Omit<McpServer, 'targets'>,
): McpManifest => ({
  servers: { probe: { ...server, targets: [...MCP_TARGETS] } },
})
