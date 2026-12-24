import type { McpServer } from '../domains/mcp/types/McpServer'
import type { RenderedServer } from './types/RenderedServer'
import type { RenderedServers } from './types/RenderedServers'

/**
 * Renders the servers of one JSON client. A server whose secret is not set in
 * this shell is named in `skipped`: it is not wanted gone, only unknown, so an
 * installed copy has to survive the run.
 */
export const renderJsonServers = (
  entries: [string, McpServer][],
  render: (server: McpServer) => RenderedServer,
): RenderedServers => {
  const servers: Record<string, unknown> = {}
  const missing: string[] = []
  const skipped: string[] = []

  for (const [name, server] of entries) {
    const result = render(server)
    missing.push(...result.missing)
    if (result.rendered === undefined) skipped.push(name)
    else servers[name] = result.rendered
  }

  return { servers, missing, skipped }
}
