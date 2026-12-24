import type { McpOverride } from '../types/McpOverride'

export const MCP_OVERRIDE_KEYS = [
  'args_append',
  'env',
  'headers_helper',
] as const satisfies (keyof McpOverride)[]
