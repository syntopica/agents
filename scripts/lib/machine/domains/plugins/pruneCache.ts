import { pruneOrphanCacheDirectories } from './pruneOrphanCacheDirectories'
import { readMarketplaces } from './readMarketplaces'
import type { PluginsPaths } from './types/PluginsPaths'
import type { PruneCacheResult } from './types/PruneCacheResult'

/**
 * Reads the marketplaces again, because the apply can have just added some.
 * Without a usable list every cache directory would read as an orphan, so
 * nothing is removed.
 */
export const pruneCache = async (
  paths: PluginsPaths,
): Promise<PruneCacheResult> => {
  try {
    const marketplaces = await readMarketplaces(paths.marketplaces)

    if (marketplaces.length === 0) {
      return {
        pruned: 0,
        messages: ['cache not pruned: no known marketplaces were found'],
      }
    }

    const { length } = await pruneOrphanCacheDirectories({
      cacheDir: paths.cache,
      marketplaces,
    })

    return {
      pruned: length,
      messages:
        length === 0
          ? []
          : [`pruned ${String(length)} orphan cache directories`],
    }
  } catch (error) {
    return {
      pruned: 0,
      messages: [`cache not pruned: ${(error as Error).message}`],
    }
  }
}
