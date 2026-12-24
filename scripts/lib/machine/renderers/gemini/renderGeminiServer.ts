import { serverEnvForTarget } from '../../domains/mcp/serverEnvForTarget'
import type { McpServer } from '../../domains/mcp/types/McpServer'
import { expandedCommand } from '../claude/expandedCommand'
import { renderArgs } from '../claude/renderArgs'
import { renderClaudeValueMap } from '../claude/renderClaudeValueMap'

export const renderGeminiServer = (
  server: McpServer,
  env: NodeJS.ProcessEnv,
) => {
  const envMap = renderClaudeValueMap(serverEnvForTarget(server, 'gemini'), env)
  const headerMap = renderClaudeValueMap(server.headers ?? {}, env)
  const { args, missing: missingArgs } = renderArgs(
    server,
    'gemini',
    (source) => renderClaudeValueMap(source, env),
  )
  const missing = [...envMap.missing, ...headerMap.missing, ...missingArgs]
  if (missing.length > 0) return { rendered: undefined, missing }

  const timeout =
    server.startup_timeout_sec === undefined
      ? {}
      : { timeout: server.startup_timeout_sec * 1000 }

  if (server.transport === 'stdio') {
    return {
      rendered: {
        command: expandedCommand(server.command),
        ...(args.length > 0 ? { args } : {}),
        ...(Object.keys(envMap.values).length > 0
          ? { env: envMap.values }
          : {}),
        ...timeout,
      },
      missing,
    }
  }

  return {
    rendered: {
      ...(server.transport === 'http'
        ? { httpUrl: server.url }
        : { url: server.url }),
      ...(Object.keys(headerMap.values).length > 0
        ? { headers: headerMap.values }
        : {}),
      ...timeout,
    },
    missing,
  }
}
