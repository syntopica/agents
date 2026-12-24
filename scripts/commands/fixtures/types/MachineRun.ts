import type { RunReport } from '../../../lib/machine/types/RunReport'

export interface MachineRun {
  status: number | null
  stderr: string
  report: RunReport | undefined
}
