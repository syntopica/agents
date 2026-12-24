import { runBoundedCommand } from '../process/runBoundedCommand'
import { classifyLiveProbe } from './classifyLiveProbe'
import type { LiveProbeDefinition } from './types/LiveProbeDefinition'
import type { LiveProbeResult } from './types/LiveProbeResult'

export const runLiveProbe = async (
  { platformId, capability, command, args, timeoutMs }: LiveProbeDefinition,
  env: NodeJS.ProcessEnv = process.env,
): Promise<LiveProbeResult> => {
  const failed = {
    platformId,
    capability,
    status: 'failed' as const,
    exitCode: null,
  }
  try {
    const { output, exitCode, timedOut } = await runBoundedCommand({
      command,
      args,
      env,
      timeoutMs,
    })
    if (timedOut) return { ...failed, summary: 'probe timed out', timedOut }
    const status = classifyLiveProbe(output, exitCode, capability)
    return {
      platformId,
      capability,
      status,
      summary: `probe completed with ${status}`,
      timedOut,
      exitCode,
    }
  } catch {
    return {
      ...failed,
      summary: 'probe process could not start',
      timedOut: false,
    }
  }
}
