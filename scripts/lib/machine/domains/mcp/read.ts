import { readTarget } from './readTarget'
import type { McpState } from './types/McpState'
import type { McpTarget } from './types/McpTarget'

export const read = async (
  paths: Record<McpTarget, string>,
): Promise<McpState> => ({
  byTarget: {
    'claude-personal': await readTarget(
      'claude-personal',
      paths['claude-personal'],
    ),
    'claude-secondary': await readTarget(
      'claude-secondary',
      paths['claude-secondary'],
    ),
    codex: await readTarget('codex', paths.codex),
    gemini: await readTarget('gemini', paths.gemini),
    cursor: await readTarget('cursor', paths.cursor),
  },
})
