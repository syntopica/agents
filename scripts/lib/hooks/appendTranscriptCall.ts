import { appendFileSync } from 'node:fs'

/**
 * Add one tool call to a session transcript written by a test.
 *
 * @param {string} transcript - Transcript file; created when missing.
 * @param {Record<string, unknown>} call - Tool call to record.
 */
export const appendTranscriptCall = (
  transcript: string,
  call: Record<string, unknown>,
): void => {
  appendFileSync(
    transcript,
    '\n' + JSON.stringify({ message: { content: [call] } }) + '\n',
  )
}
