import { ROLLOUT_HEADER_LIMIT } from './constants/ROLLOUT_HEADER_LIMIT'
import { ROLLOUT_LONG_HEADER_LIMIT } from './constants/ROLLOUT_LONG_HEADER_LIMIT'
import { readRolloutHead } from './readRolloutHead'
import type { SessionFinding } from './types/SessionFinding'

export const readRolloutHeader = async (
  path: string,
): Promise<SessionFinding> => {
  let contents = ''
  for (const limit of [ROLLOUT_HEADER_LIMIT, ROLLOUT_LONG_HEADER_LIMIT]) {
    const head = await readRolloutHead(path, limit)
    contents = head.toString('utf8').trimStart()
    if (head.length < limit || contents.includes('\n')) break
    if (limit === ROLLOUT_LONG_HEADER_LIMIT)
      return { path, status: 'unread', summary: 'header exceeds 1 MiB' }
  }

  const firstRecord = contents
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0)
  if (firstRecord === undefined) {
    return {
      path,
      status: 'malformed',
      summary: 'session has no usable records',
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(firstRecord) as unknown
  } catch {
    return {
      path,
      status: 'malformed',
      summary: 'first record is not valid JSON',
    }
  }
  if (typeof parsed !== 'object' || parsed === null || !('type' in parsed)) {
    return {
      path,
      status: 'malformed',
      summary: 'first record is not session_meta',
    }
  }
  if (parsed.type !== 'session_meta' || !('payload' in parsed)) {
    return {
      path,
      status: 'malformed',
      summary: 'first record is not session_meta',
    }
  }

  const payload = parsed.payload
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    return {
      path,
      status: 'malformed',
      summary: 'session_meta has no session id',
    }
  }
  if (typeof payload.id !== 'string' || payload.id.length === 0) {
    return {
      path,
      status: 'malformed',
      summary: 'session_meta has no session id',
    }
  }
  return {
    path,
    status: 'ok',
    sessionId: payload.id,
    summary: 'valid session_meta header',
  }
}
