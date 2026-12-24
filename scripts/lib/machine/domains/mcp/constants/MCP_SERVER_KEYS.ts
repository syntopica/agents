import type { McpServer } from '../types/McpServer'

export const MCP_SERVER_KEYS = [
  'targets',
  'transport',
  'command',
  'args',
  'url',
  'env',
  'headers',
  'startup_timeout_sec',
  'required',
  'default_tools_approval_mode',
  'disabled',
  'target_overrides',
] as const satisfies (keyof McpServer)[]
