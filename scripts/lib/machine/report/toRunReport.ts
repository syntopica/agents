import type { RunReport } from '../types/RunReport'

/** A run is ok when no domain failed; a secret still to provide is no failure. */
export const toRunReport = (report: Omit<RunReport, 'ok'>): RunReport => ({
  ...report,
  ok: report.domains.every(({ status }) => status !== 'failed'),
})
