import { plan } from './plan'
import type { PlanInput } from './types/PlanInput'
import type { PluginsPlan } from './types/PluginsPlan'

/** A linked settings file has one writer, including after a default-profile install. */
export const planSharedSettings = (input: PlanInput): PluginsPlan => {
  const conflicts = input.manifest.plugins.filter(
    ({ enabled }) => enabled['claude-personal'] !== enabled['claude-secondary'],
  )
  if (conflicts.length > 0) {
    return {
      ok: false,
      status: 'failed',
      messages: conflicts.map(
        ({ id }) =>
          `${id}: shared settings.json requires matching plugin enablement across profiles`,
      ),
    }
  }
  return {
    ok: true,
    changes: plan(input).filter(
      ({ profile }) => profile !== 'claude-secondary',
    ),
  }
}
