import type { DomainResult } from '../../types/DomainResult'
import { toMissingSourcesMessage } from './toMissingSourcesMessage'
import type { ToCapabilitiesDomainResultInput } from './types/ToCapabilitiesDomainResultInput'

/** Without its build output the domain is not converged, however little moved. */
export const toCapabilitiesDomainResult = ({
  missing,
  changes,
  messages,
}: ToCapabilitiesDomainResultInput): DomainResult => {
  const domain = 'capabilities'
  if (missing.length > 0) {
    return {
      domain,
      status: 'failed',
      changes: 0,
      messages: [toMissingSourcesMessage(missing)],
    }
  }

  return {
    domain,
    status: changes === 0 ? 'converged' : 'changed',
    changes,
    messages,
  }
}
