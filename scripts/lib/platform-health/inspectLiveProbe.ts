import { findCommandOnPath } from './findCommandOnPath'
import { runLiveProbe } from './runLiveProbe'
import type { LiveProbeDefinition } from './types/LiveProbeDefinition'
import type { LiveProbeResult } from './types/LiveProbeResult'

/**
 * Run a probe only when its CLI exists: a platform is also active from its
 * desktop application alone. `unsupported` ranks below every file check, so the
 * result of that check stays.
 */
export const inspectLiveProbe = async (
  definition: LiveProbeDefinition,
  env: NodeJS.ProcessEnv,
): Promise<LiveProbeResult> =>
  (await findCommandOnPath(definition.command, env['PATH'])) === undefined
    ? {
        platformId: definition.platformId,
        capability: definition.capability,
        status: 'unsupported',
        summary: `${definition.command} CLI is not installed`,
        timedOut: false,
        exitCode: null,
      }
    : runLiveProbe(definition, env)
