import { collectMissingLinkSources } from './collectMissingLinkSources'
import { toMissingSourcesMessage } from './toMissingSourcesMessage'
import type { CapabilityTarget } from './types/CapabilityTarget'

/** A link command with nothing built would change nothing and report success. */
export const assertLinkSourcesExist = async (
  links: CapabilityTarget['links'],
) => {
  const missing = await collectMissingLinkSources(links)
  if (missing.length > 0) throw new Error(toMissingSourcesMessage(missing))
}
