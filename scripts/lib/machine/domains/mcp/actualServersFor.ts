import { normalizeCodexServer } from './normalizeCodexServer'
import type { McpTarget } from './types/McpTarget'

export const actualServersFor = (
  target: McpTarget,
  raw: Record<string, unknown>,
): Record<string, unknown> =>
  target === 'codex'
    ? Object.fromEntries(
        Object.entries(raw).map(([name, record]) => [
          name,
          normalizeCodexServer(record as Record<string, string>),
        ]),
      )
    : raw
