import type { RenderedServers } from '../../../renderers/types/RenderedServers'

export interface RenderedTarget extends RenderedServers {
  /** Codex only: the tables to write, which `servers` holds in parsed form. */
  toml?: string
}
