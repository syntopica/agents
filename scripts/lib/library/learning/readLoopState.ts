import { readExistingJson } from '../../machine/files/readExistingJson'
import type { LoopState } from './types/LoopState'

/** The state of the last run; nothing when there is none or it is unusable. */
export const readLoopState = async (
  path: string,
): Promise<LoopState | undefined> => {
  const { date, attempts, failed } = await readExistingJson(path).catch(
    (): Record<string, unknown> => ({}),
  )
  return typeof date === 'string' &&
    typeof attempts === 'number' &&
    Array.isArray(failed)
    ? { date, attempts, failed: failed.map(String) }
    : undefined
}
