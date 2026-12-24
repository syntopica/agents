import { planDeclaredPlugin } from './planDeclaredPlugin'
import { planMarketplaces } from './planMarketplaces'
import { planRemovals } from './planRemovals'
import type { PlanInput } from './types/PlanInput'
import type { PluginChange } from './types/PluginChange'

/**
 * Only user-scoped plugins are converged. One installed for a project belongs
 * to that project, and the CLI can only remove it from inside it.
 */
export const plan = ({ manifest, state }: PlanInput): PluginChange[] => {
  const installed = state.installed.filter(({ scope }) => scope === 'user')
  const actual = new Map(installed.map((plugin) => [plugin.id, plugin]))

  return [
    ...planMarketplaces({ manifest, state }),
    ...manifest.plugins.flatMap((plugin) =>
      planDeclaredPlugin({ plugin, installed: actual.get(plugin.id), state }),
    ),
    ...planRemovals({ manifest, state: { ...state, installed } }),
  ]
}
