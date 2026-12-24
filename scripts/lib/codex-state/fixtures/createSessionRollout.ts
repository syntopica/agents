import { mkdir, utimes, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { parseRolloutTimestamp } from '../parseRolloutTimestamp'

/** Last written when its name says it started, unless `lastWrite` is given. */
export const createSessionRollout = async (
  sessionsDir: string,
  relativePath: string,
  lastWrite = parseRolloutTimestamp(relativePath) ?? new Date(),
): Promise<string> => {
  const path = join(sessionsDir, relativePath)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, '{"type":"session_meta","payload":{"id":"fixture"}}\n')
  await utimes(path, lastWrite, lastWrite)
  return path
}
