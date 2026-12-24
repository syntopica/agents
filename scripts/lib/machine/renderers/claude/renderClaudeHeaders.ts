import type { McpServer } from '../../domains/mcp/types/McpServer'
import type { McpTarget } from '../../domains/mcp/types/McpTarget'
import { renderClaudeValueMap } from './renderClaudeValueMap'

export const renderClaudeHeaders = (
  server: McpServer,
  target: McpTarget,
  env: NodeJS.ProcessEnv,
) => {
  const headersHelper = server.target_overrides?.[target]?.headers_helper

  if (headersHelper !== undefined) {
    return { fields: { headersHelper }, missing: [] }
  }

  const { values, missing } = renderClaudeValueMap(server.headers ?? {}, env)

  return {
    fields: Object.keys(values).length > 0 ? { headers: values } : {},
    missing,
  }
}
