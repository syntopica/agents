import type { McpManifest } from './types/McpManifest'
import type { McpTarget } from './types/McpTarget'

/** The servers one client should have: declared for it and not disabled. */
export const serversForTarget = (manifest: McpManifest, target: McpTarget) =>
  Object.entries(manifest.servers).filter(
    ([, server]) => server.targets.includes(target) && server.disabled !== true,
  )
