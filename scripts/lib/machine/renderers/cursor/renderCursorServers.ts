import { serversForTarget } from '../../domains/mcp/serversForTarget'
import type { McpManifest } from '../../domains/mcp/types/McpManifest'
import { renderJsonServers } from '../renderJsonServers'
import { renderCursorServer } from './renderCursorServer'

export const renderCursorServers = (
  manifest: McpManifest,
  env: NodeJS.ProcessEnv,
) =>
  renderJsonServers(serversForTarget(manifest, 'cursor'), (server) =>
    renderCursorServer(server, env),
  )
