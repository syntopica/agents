/**
 * The JSON-RPC answer in an HTTP body, sent either as plain JSON or as an event
 * stream. A stream may open with an empty event and carry notifications first,
 * so the first event that holds a result or an error is the answer.
 */
export const readMcpResponse = (
  body: string,
): Record<string, unknown> | undefined => {
  const events = body.split(/\r?\n\r?\n/).map((event) =>
    event
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice('data:'.length))
      .join('\n'),
  )
  for (const candidate of [body, ...events]) {
    try {
      const parsed = JSON.parse(candidate) as unknown
      if (typeof parsed !== 'object' || parsed === null) continue
      if (candidate === body || 'result' in parsed || 'error' in parsed)
        return parsed as Record<string, unknown>
    } catch {
      continue
    }
  }
  return undefined
}
