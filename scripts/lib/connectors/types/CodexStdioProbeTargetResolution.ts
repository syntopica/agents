import type { CodexStdioProbeTarget } from './CodexStdioProbeTarget'

/** What can be probed, and why each remaining required connector cannot. */
export interface CodexStdioProbeTargetResolution {
  targets: ReadonlyMap<string, CodexStdioProbeTarget>
  errors: ReadonlyMap<string, string>
}
