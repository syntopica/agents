import { toRunReport } from './toRunReport'
import type { ToFailedRunReportInput } from './types/ToFailedRunReportInput'

export const toFailedRunReport = ({
  runId,
  profile,
  messages,
}: ToFailedRunReportInput) =>
  toRunReport({
    runId,
    profile,
    domains: [{ domain: 'machine', status: 'failed', changes: 0, messages }],
  })
