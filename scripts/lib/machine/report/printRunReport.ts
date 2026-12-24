import type { RunReport } from '../types/RunReport'
import { formatRunReport } from './formatters/formatRunReport'

/** Prints the report and makes the command exit non-zero when a domain failed. */
export const printRunReport = (report: RunReport, asJson: boolean) => {
  console.log(formatRunReport(report, asJson))
  if (!report.ok) process.exitCode = 1
}
