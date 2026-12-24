import { serversForTarget } from '../../domains/mcp/serversForTarget'
import type { McpManifest } from '../../domains/mcp/types/McpManifest'
import { renderJsonServers } from '../renderJsonServers'
import { renderGeminiServer } from './renderGeminiServer'

export const renderGeminiServers = (
  manifest: McpManifest,
  env: NodeJS.ProcessEnv,
) =>
  renderJsonServers(serversForTarget(manifest, 'gemini'), (server) =>
    renderGeminiServer(server, env),
  )
