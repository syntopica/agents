import { pathExists } from '../../../link/operations/pathExists'
import type { CapabilityTarget } from './types/CapabilityTarget'

/** A link command with nothing built would change nothing and report success. */
export const assertLinkSourcesExist = async (
  links: CapabilityTarget['links'],
) => {
  const missing: string[] = []
  for (const { source } of links) {
    if (!(await pathExists(source))) missing.push(source)
  }
  if (missing.length > 0) {
    throw new Error(
      `nothing was linked, the build output is missing: ${missing.join(', ')}. Run \`pnpm run build\` first.`,
    )
  }
}
