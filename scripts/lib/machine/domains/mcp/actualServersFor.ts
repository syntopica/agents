import { normalizeCodexServer } from './normalizeCodexServer'
import type { McpTarget } from './types/McpTarget'

export const actualServersFor = (
  target: McpTarget,
  raw: Record<string, unknown>,
  desired?: Record<string, unknown>,
): Record<string, unknown> =>
  target === 'codex'
    ? Object.fromEntries(
        Object.entries(raw).map(([name, record]) => {
          const value = normalizeCodexServer(record as Record<string, string>)
          const expected = desired?.[name]
          // An undeclared helper belongs to the user on an unchanged endpoint.
          if (
            expected &&
            typeof expected === 'object' &&
            !('http_headers_helper' in expected)
          ) {
            delete value.http_headers_helper
          }
          return [name, value]
        }),
      )
    : raw
