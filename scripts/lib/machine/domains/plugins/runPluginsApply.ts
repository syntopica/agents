import type { DomainResult } from '../../types/DomainResult'
import { apply } from './apply'
import { pruneCache } from './pruneCache'
import { readPluginsPlan } from './readPluginsPlan'
import { toPluginsApplyStatus } from './toPluginsApplyStatus'
import type { RunPluginsApplyInput } from './types/RunPluginsApplyInput'

export const runPluginsApply = async ({
  parsed,
  paths,
  prune,
  run,
}: RunPluginsApplyInput): Promise<DomainResult> => {
  const planned = await readPluginsPlan({ parsed, paths })

  if (!planned.ok) {
    return {
      domain: 'plugins',
      status: planned.status,
      changes: 0,
      messages: planned.messages,
    }
  }

  const result = await apply({ changes: planned.changes, paths, run })
  const cache = prune ? await pruneCache(paths) : { pruned: 0, messages: [] }

  return {
    domain: 'plugins',
    status: toPluginsApplyStatus({ result, pruned: cache.pruned }),
    changes: result.applied.length + cache.pruned,
    messages: [
      ...result.applied.map(
        (change) => `${change.operation} ${change.id} (${change.detail})`,
      ),
      ...result.manual.map(
        (change) =>
          `manual: ${change.operation} ${change.id} (${change.detail})`,
      ),
      ...result.failed.map(
        ({ change, error }) => `failed ${change.id}: ${error}`,
      ),
      ...cache.messages,
    ],
  }
}
