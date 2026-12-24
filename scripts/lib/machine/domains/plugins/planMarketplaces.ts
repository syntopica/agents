import type { PlanInput } from './types/PlanInput'
import type { PluginChange } from './types/PluginChange'

export const planMarketplaces = ({
  manifest,
  state,
}: PlanInput): PluginChange[] => {
  const known = new Set(state.marketplaces.map(({ name }) => name))

  return manifest.marketplaces
    .filter(({ name }) => !known.has(name))
    .map(({ name, source }) => ({
      operation: 'add-marketplace' as const,
      id: name,
      detail: source,
    }))
}
