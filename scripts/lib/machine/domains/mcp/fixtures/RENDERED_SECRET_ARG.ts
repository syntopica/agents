import type { McpTarget } from '../types/McpTarget'

/** How each client gets an arg that names PROBE_KEY, set to `resolved`. */
export const RENDERED_SECRET_ARG: [McpTarget, string][] = [
  ['claude-personal', '${PROBE_KEY}'],
  ['claude-secondary', '${PROBE_KEY}'],
  ['gemini', '${PROBE_KEY}'],
  ['cursor', '${env:PROBE_KEY}'],
  // Codex expands no variable in args, so its config holds the value.
  ['codex', 'resolved'],
]
