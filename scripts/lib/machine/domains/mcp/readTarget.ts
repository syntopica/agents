import { readClaudeServers } from './readClaudeServers'
import { readCodexServers } from './readCodexServers'
import type { McpTarget } from './types/McpTarget'

export const readTarget = async (
  target: McpTarget,
  path: string,
): Promise<Record<string, unknown>> =>
  target === 'codex' ? readCodexServers(path) : readClaudeServers(path)
