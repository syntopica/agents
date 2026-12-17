import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RunPkillOptionOrderGuardParsed } from './types/RunPkillOptionOrderGuardParsed'

/**
 * Run the PreToolUse pkill option-order guard against one Bash tool call and
 * return the reason it blocks with, or null when it lets the call through.
 *
 * @param {string} command - Bash command the tool call would run.
 * @param {string} toolName - Tool the call targets; anything but Bash is ignored.
 * @returns {string | null} - Reason of the denial, or null when allowed.
 */
export const runPkillOptionOrderGuard = (
  command: string,
  toolName = 'Bash',
): string | null => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const hook = path.join(repoRoot, 'src/hooks/pkill-option-order-guard.sh')

  const raw = execFileSync('bash', [hook], {
    input: JSON.stringify({
      tool_name: toolName,
      tool_input: { command },
    }),
    encoding: 'utf8',
  }).trim()

  if (raw === '') return null
  const parsed = JSON.parse(raw) as RunPkillOptionOrderGuardParsed
  if (parsed.hookSpecificOutput?.permissionDecision !== 'deny') return null
  return parsed.hookSpecificOutput.permissionDecisionReason ?? ''
}
