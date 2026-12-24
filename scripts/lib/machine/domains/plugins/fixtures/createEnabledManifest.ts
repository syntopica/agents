import type { PluginsManifestParseResult } from '../types/PluginsManifestParseResult'
import { createPluginsManifest } from './createPluginsManifest'

/** Declares the plugin of `createPluginsHomeFiles` as that machine has it. */
export const createEnabledManifest = (
  version = '1.0.0',
): PluginsManifestParseResult => ({
  ok: true,
  manifest: createPluginsManifest({
    plugins: [
      {
        id: 'alpha@official',
        version,
        enabled: { 'claude-personal': true, 'claude-secondary': false },
      },
    ],
  }),
})
