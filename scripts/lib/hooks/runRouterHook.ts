import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { RunRouterHookParsed } from './types/RunRouterHookParsed'

/**
 * Run the UserPromptSubmit router hook against a prompt and return the directive
 * it injects, or null when it stays silent.
 *
 * Spawns the real script rather than importing the matcher, so the test covers
 * the artifact that actually ships.
 *
 * @param {string} prompt - The user prompt to route.
 * @param {string} [sessionId] - Session id for per-session lane idempotency;
 *   omitted in most tests so every call routes statelessly.
 * @param {string} [instanceDir] - Private skills directory with extra patterns;
 *   unset by default, so this machine's own patterns never decide a test.
 * @returns {string | null} - Injected additionalContext, or null if silent.
 */
export const runRouterHook = (
  prompt: string,
  sessionId?: string,
  instanceDir?: string,
): string | null => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const hook = path.join(repoRoot, 'src/hooks/user-prompt-skill-router.sh')

  const raw = execFileSync('bash', [hook], {
    input: JSON.stringify(
      sessionId ? { prompt, session_id: sessionId } : { prompt },
    ),
    encoding: 'utf8',
    env: { ...process.env, AGENTS_INSTANCE_SKILLS_DIR: instanceDir },
  }).trim()

  if (raw === '') return null

  const parsed = JSON.parse(raw) as RunRouterHookParsed
  if (parsed.hookSpecificOutput?.hookEventName !== 'UserPromptSubmit') {
    throw new Error(`unexpected hookEventName in router output: ${raw}`)
  }
  return parsed.hookSpecificOutput.additionalContext ?? null
}
