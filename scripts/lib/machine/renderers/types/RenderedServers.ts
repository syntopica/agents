export interface RenderedServers {
  servers: Record<string, unknown>
  missing: string[]
  /** Servers left out because a secret they need is not set. */
  skipped: string[]
}
