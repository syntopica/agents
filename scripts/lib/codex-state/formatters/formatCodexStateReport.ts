import { relative } from 'node:path'
import type { CodexStateReport } from '../types/CodexStateReport'

export const formatCodexStateReport = (report: CodexStateReport): string =>
  [
    `Codex state: ${report.codexDir}`,
    ...report.databases.map(
      ({ path, status, summary }) =>
        `  ${relative(report.codexDir, path)}: ${status} (${summary})`,
    ),
    `Sessions: ${String(report.sessionCount)} files, ${String(report.sessionBytes)} bytes`,
    `Malformed sessions: ${String(report.malformedSessions.length)}`,
    `Sessions that could not be read: ${String(report.unreadSessions)}`,
  ].join('\n')
