export interface RenderedServer {
  rendered: Record<string, unknown> | undefined
  missing: string[]
}
