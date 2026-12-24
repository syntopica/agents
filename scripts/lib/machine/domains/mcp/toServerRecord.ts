/** The `mcpServers` value of a client config, or nothing when it is no object. */
export const toServerRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {}
