import { renderClaudeServers } from '../../renderers/claude/renderClaudeServers'
import { renderCodexServers } from '../../renderers/codex/renderCodexServers'
import { renderCursorServers } from '../../renderers/cursor/renderCursorServers'
import { renderGeminiServers } from '../../renderers/gemini/renderGeminiServers'
import { desiredCodexServers } from './desiredCodexServers'
import type { McpManifest } from './types/McpManifest'
import type { McpTarget } from './types/McpTarget'
import type { RenderedTarget } from './types/RenderedTarget'

export const renderTarget = (
  manifest: McpManifest,
  target: McpTarget,
  env: NodeJS.ProcessEnv,
): RenderedTarget => {
  if (target === 'codex') {
    const { toml, missing, skipped } = renderCodexServers(manifest, env)
    return {
      servers: desiredCodexServers(manifest, env),
      missing,
      skipped,
      toml,
    }
  }
  if (target === 'gemini') return renderGeminiServers(manifest, env)
  if (target === 'cursor') return renderCursorServers(manifest, env)

  return renderClaudeServers(manifest, target, env)
}
