import type { DomainResult } from '../../types/DomainResult'
import { readPluginsPlan } from './readPluginsPlan'
import type { ReadPluginsPlanInput } from './types/ReadPluginsPlanInput'

export const runPluginsDiff = async (
  input: ReadPluginsPlanInput,
): Promise<DomainResult> => {
  const planned = await readPluginsPlan(input)

  if (!planned.ok) {
    return {
      domain: 'plugins',
      status: planned.status,
      changes: 0,
      messages: planned.messages,
    }
  }

  return {
    domain: 'plugins',
    status: planned.changes.length === 0 ? 'converged' : 'changed',
    changes: planned.changes.length,
    messages: planned.changes.map(
      (change) => `${change.operation} ${change.id} (${change.detail})`,
    ),
  }
}
