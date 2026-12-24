import { pathExists } from '../../../link/operations/pathExists'
import type { CapabilityTarget } from './types/CapabilityTarget'

/** Build output that a link needs and is not there; a native link has none. */
export const collectMissingLinkSources = async (
  links: CapabilityTarget['links'],
): Promise<string[]> => {
  const missing: string[] = []
  for (const { source, method } of links) {
    if (method !== 'native' && !(await pathExists(source))) missing.push(source)
  }
  return missing
}
