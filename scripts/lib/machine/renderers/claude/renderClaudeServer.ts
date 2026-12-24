import { serverEnvForTarget } from '../../domains/mcp/serverEnvForTarget'
import type { McpServer } from '../../domains/mcp/types/McpServer'
import type { McpTarget } from '../../domains/mcp/types/McpTarget'
import { expandedCommand } from './expandedCommand'
import { renderArgs } from './renderArgs'
import { renderClaudeHeaders } from './renderClaudeHeaders'
import { renderClaudeValueMap } from './renderClaudeValueMap'

export const renderClaudeServer = (
  server: McpServer,
  target: McpTarget,
  env: NodeJS.ProcessEnv,
) => {
  const envMap = renderClaudeValueMap(serverEnvForTarget(server, target), env)
  const headers = renderClaudeHeaders(server, target, env)
  const { args, missing: missingArgs } = renderArgs(server, target, (source) =>
    renderClaudeValueMap(source, env),
  )
  const missing = [...envMap.missing, ...headers.missing, ...missingArgs]
  if (missing.length > 0) return { rendered: undefined, missing }

  if (server.transport === 'stdio') {
    return {
      rendered: {
        type: 'stdio',
        command: expandedCommand(server.command),
        ...(args.length > 0 ? { args } : {}),
        ...(Object.keys(envMap.values).length > 0
          ? { env: envMap.values }
          : {}),
      },
      missing,
    }
  }

  return {
    rendered: { type: server.transport, url: server.url, ...headers.fields },
    missing,
  }
}
