/** What the last run left undone, so that only that is repeated. */
export interface LoopState {
  /** The day of the last attempt, as `YYYY-MM-DD`. */
  date: string
  /** The first run and every repeat of its failed stages. */
  attempts: number
  failed: string[]
}
