import type { McpServer } from '../types/McpServer'

/** What every client keeps of a server; the rest is Codex policy. */
export const toSharedDefinition = ({
  transport,
  command,
  args,
  url,
  env,
  headers,
}: McpServer) => ({ transport, command, args, url, env, headers })
