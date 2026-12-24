import type { CapabilityStatus } from './types/CapabilityStatus'
import type { PlatformCapability } from './types/PlatformCapability'

export const classifyLiveProbe = (
  output: string,
  exitCode: number | null,
  capability: PlatformCapability,
): CapabilityStatus => {
  if (/no MCP servers configured/i.test(output)) return 'failed'
  if (/logged in using an API key/i.test(output)) return 'failed'
  if (/failed to connect|failed to import|disconnected/i.test(output))
    return 'degraded'
  if (
    /needs authentication|signed.?out|authentication required/i.test(output)
  ) {
    return 'auth-required'
  }
  // An MCP table prints the same words in its auth column for a working server.
  if (capability === 'security' && /not logged in/i.test(output))
    return 'auth-required'
  return exitCode === 0 ? 'healthy' : 'failed'
}
