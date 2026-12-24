import { serverEnvForTarget } from '../../domains/mcp/serverEnvForTarget'
import { serversForTarget } from '../../domains/mcp/serversForTarget'
import type { McpManifest } from '../../domains/mcp/types/McpManifest'
import { renderArgs } from '../claude/renderArgs'
import { resolveValueMap } from '../claude/resolveValueMap'
import { renderCodexServer } from './renderCodexServer'

export const renderCodexServers = (
  manifest: McpManifest,
  env: NodeJS.ProcessEnv,
) => {
  const blocks: string[] = []
  const missing: string[] = []
  const names: string[] = []
  const skipped: string[] = []

  for (const [name, server] of serversForTarget(manifest, 'codex')) {
    const envMap = resolveValueMap(serverEnvForTarget(server, 'codex'), env)
    const args = renderArgs(server, 'codex', (source) =>
      resolveValueMap(source, env),
    )
    const serverMissing = [...envMap.missing, ...args.missing]
    if (serverMissing.length > 0) {
      missing.push(...serverMissing)
      skipped.push(name)
      continue
    }

    blocks.push(renderCodexServer(name, server, args.args, envMap.values))
    names.push(name)
  }

  return { toml: blocks.join('\n\n'), missing, names, skipped }
}
