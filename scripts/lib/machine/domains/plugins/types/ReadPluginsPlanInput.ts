import type { PluginsManifestParseResult } from './PluginsManifestParseResult'
import type { PluginsPaths } from './PluginsPaths'

export interface ReadPluginsPlanInput {
  parsed: PluginsManifestParseResult | undefined
  paths: PluginsPaths
}
