import { join } from 'node:path'
import { readEnabledPlugins } from '../../machine/domains/plugins/readEnabledPlugins'
import { readInstalledPlugins } from '../../machine/domains/plugins/readInstalledPlugins'
import type { PluginRoot } from './types/PluginRoot'

/** The enabled Claude plugins and where each one is installed. */
export const listClaudePluginRoots = async (
  claudeHome: string,
): Promise<PluginRoot[]> => {
  const enabled = await readEnabledPlugins(join(claudeHome, 'settings.json'))
  const installed = await readInstalledPlugins(
    join(claudeHome, 'plugins', 'installed_plugins.json'),
  )
  return installed
    .filter(({ id }) => enabled[id] === true)
    .map(({ id, installPath }) => ({
      name: id.split('@')[0] ?? id,
      root: installPath,
    }))
}
