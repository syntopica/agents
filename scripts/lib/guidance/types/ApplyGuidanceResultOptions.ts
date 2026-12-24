import type { ReconciliationResult } from './ReconciliationResult'

export interface ApplyGuidanceResultOptions {
  home: string
  codexDir?: string
  canonicalDir: string
  stateDir: string
  runId: string
  result: ReconciliationResult
}
