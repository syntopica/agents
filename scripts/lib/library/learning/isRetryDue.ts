import { MAX_LOOP_ATTEMPTS } from './constants/MAX_LOOP_ATTEMPTS'
import type { LoopState } from './types/LoopState'

/** Whether a failed run gets another attempt: one a day, up to the limit. */
export const isRetryDue = (state: LoopState | undefined, today: string) =>
  state !== undefined &&
  state.failed.length > 0 &&
  state.attempts < MAX_LOOP_ATTEMPTS &&
  state.date !== today
