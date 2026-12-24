import type { ObservationSummary } from './ObservationSummary'
import type { ObservedTurn } from './ObservedTurn'

export interface ObservationResult {
  summary: ObservationSummary
  turns: ObservedTurn[]
  /** Requests and skill calls in order, one list per transcript. */
  transcripts: ObservedTurn[][]
  index: Record<string, number>
  /** What each transcript invoked, so an unchanged one still counts. */
  invocationsByFile: Record<string, Record<string, number>>
}
