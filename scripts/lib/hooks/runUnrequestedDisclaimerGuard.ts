import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RunUnrequestedDisclaimerGuardParsed } from './types/RunUnrequestedDisclaimerGuardParsed'

/**
 * Run the PostToolUse disclaimer guard against one tool call and return what it
 * tells the agent, or null when it stays silent.
 *
 * @param {string} toolName - Tool that made the write.
 * @param {Record<string, unknown>} toolInput - Input of that tool call.
 * @param {string} transcriptPath - Session transcript holding the user's messages.
 * @returns {string | null} - Context for the agent, or null when silent.
 */
export const runUnrequestedDisclaimerGuard = (
  toolName: string,
  toolInput: Record<string, unknown>,
  transcriptPath = '',
): string | null => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const hook = path.join(repoRoot, 'src/hooks/unrequested-disclaimer-guard.sh')

  const raw = execFileSync('bash', [hook], {
    input: JSON.stringify({
      tool_name: toolName,
      tool_input: toolInput,
      transcript_path: transcriptPath,
    }),
    encoding: 'utf8',
  }).trim()

  if (raw === '') return null
  const parsed = JSON.parse(raw) as RunUnrequestedDisclaimerGuardParsed
  return parsed.hookSpecificOutput?.additionalContext ?? null
}
