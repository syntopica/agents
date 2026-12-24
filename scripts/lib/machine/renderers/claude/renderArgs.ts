import type { McpServer } from '../../domains/mcp/types/McpServer'
import type { McpTarget } from '../../domains/mcp/types/McpTarget'
import type { McpValue } from '../../domains/mcp/types/McpValue'
import { expandHomePlaceholder } from './expandHomePlaceholder'
import type { ResolvedMap } from './types/ResolvedMap'

/**
 * The args of one server for one client. A secret reference goes through the
 * same renderer as the env values, so each client gets the form it can expand.
 */
export const renderArgs = (
  server: McpServer,
  target: McpTarget,
  renderValues: (source: Record<string, McpValue>) => ResolvedMap,
) => {
  const declared = [
    ...(server.args ?? []),
    ...(server.target_overrides?.[target]?.args_append ?? []),
  ].map((value) =>
    typeof value === 'string' ? expandHomePlaceholder(value) : value,
  )
  const { values, missing } = renderValues(
    Object.fromEntries(
      declared.map((value, index) => [String(index), value] as const),
    ),
  )

  return { args: Object.values(values), missing }
}
