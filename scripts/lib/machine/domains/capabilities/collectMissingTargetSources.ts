import { collectMissingLinkSources } from './collectMissingLinkSources'
import { isCapabilityTargetDetected } from './isCapabilityTargetDetected'
import type { CapabilityTarget } from './types/CapabilityTarget'

/** The build output that the clients on this machine need and is not there. */
export const collectMissingTargetSources = async (
  targets: CapabilityTarget[],
): Promise<string[]> => {
  const missing: string[] = []
  for (const target of targets) {
    if (
      target.support === 'supported' &&
      (await isCapabilityTargetDetected(target))
    ) {
      missing.push(...(await collectMissingLinkSources(target.links)))
    }
  }
  return [...new Set(missing)]
}
