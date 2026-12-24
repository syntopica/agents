import type { DomainResult } from '../../types/DomainResult'
import { toMcpChangeMessage } from './toMcpChangeMessage'
import type { McpApplyResult } from './types/McpApplyResult'

/**
 * An unresolved secret reference is not a failure: a run writes what it can
 * and reports which environment references the machine still has to provide.
 */
export const toMcpDomainResult = ({
  changes,
  missing,
  failures,
}: McpApplyResult): DomainResult => {
  const messages = [
    ...failures.map((failure) => `failed ${failure}`),
    ...(missing.length === 0
      ? []
      : [`unresolved secret references: ${[...new Set(missing)].join(', ')}`]),
    ...changes.map((change) => toMcpChangeMessage(change)),
  ]
  const report = { domain: 'mcp', changes: changes.length, messages }

  if (failures.length > 0) return { ...report, status: 'failed' }
  if (missing.length > 0) return { ...report, status: 'needs-secret' }

  return { ...report, status: changes.length === 0 ? 'converged' : 'changed' }
}
