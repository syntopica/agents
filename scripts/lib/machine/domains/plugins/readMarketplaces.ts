import { isRecord } from '../../../guidance/isRecord'
import { readExistingJson } from '../../files/readExistingJson'
import { toMarketplaceSource } from './toMarketplaceSource'
import type { PluginMarketplaceEntry } from './types/PluginMarketplaceEntry'

export const readMarketplaces = async (
  path: string,
): Promise<PluginMarketplaceEntry[]> => {
  const parsed = await readExistingJson(path)

  return Object.entries(parsed)
    .map(([name, value]) => ({
      name,
      source: toMarketplaceSource(
        isRecord(value) ? value['source'] : undefined,
      ),
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
}
