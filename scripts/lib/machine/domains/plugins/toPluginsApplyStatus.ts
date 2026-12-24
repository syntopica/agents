import type { MachineStatus } from '../../types/MachineStatus'
import type { ToPluginsApplyStatusInput } from './types/ToPluginsApplyStatusInput'

export const toPluginsApplyStatus = ({
  result,
  pruned,
}: ToPluginsApplyStatusInput): MachineStatus => {
  if (result.failed.length > 0) {
    return 'failed'
  }

  // A manual change is drift that is still there, as the diff reports it.
  return result.applied.length + result.manual.length + pruned === 0
    ? 'converged'
    : 'changed'
}
