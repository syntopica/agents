import { serverEnvForTarget } from '../../domains/mcp/serverEnvForTarget'
import type { McpServer } from '../../domains/mcp/types/McpServer'
import { expandedCommand } from '../claude/expandedCommand'
import { renderArgs } from '../claude/renderArgs'
import { renderCursorValueMap } from './renderCursorValueMap'

export const renderCursorServer = (
  server: McpServer,
  env: NodeJS.ProcessEnv,
) => {
  const envMap = renderCursorValueMap(serverEnvForTarget(server, 'cursor'), env)
  const headerMap = renderCursorValueMap(server.headers ?? {}, env)
  const { args, missing: missingArgs } = renderArgs(
    server,
    'cursor',
    (source) => renderCursorValueMap(source, env),
  )
  const missing = [...envMap.missing, ...headerMap.missing, ...missingArgs]
  if (missing.length > 0) return { rendered: undefined, missing }

  if (server.transport === 'stdio') {
    return {
      rendered: {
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
    rendered: {
      url: server.url,
      ...(Object.keys(headerMap.values).length > 0
        ? { headers: headerMap.values }
        : {}),
    },
    missing,
  }
}
