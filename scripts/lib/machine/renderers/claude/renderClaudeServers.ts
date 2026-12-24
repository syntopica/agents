import { serversForTarget } from '../../domains/mcp/serversForTarget'
import type { McpManifest } from '../../domains/mcp/types/McpManifest'
import type { McpTarget } from '../../domains/mcp/types/McpTarget'
import { renderJsonServers } from '../renderJsonServers'
import { renderClaudeServer } from './renderClaudeServer'

export const renderClaudeServers = (
  manifest: McpManifest,
  target: McpTarget,
  env: NodeJS.ProcessEnv,
) =>
  renderJsonServers(serversForTarget(manifest, target), (server) =>
    renderClaudeServer(server, target, env),
  )
