import { applyCodexHttpProbes } from './applyCodexHttpProbes'
import { applyCodexStdioProbes } from './applyCodexStdioProbes'
import { probeStdioMcp } from './probeStdioMcp'
import { readProfileConnectorStatus } from './readProfileConnectorStatus'
import { resolveAgentCliExecutable } from './resolveAgentCliExecutable'
import { resolveConnectorBoundary } from './resolveConnectorBoundary'
import { runClaudeMcpList } from './runClaudeMcpList'
import { runCodexMcpList } from './runCodexMcpList'
import type { CodexStdioProbeTarget } from './types/CodexStdioProbeTarget'
import type { ConnectorDefinition } from './types/ConnectorDefinition'
import type { ConnectorProfile } from './types/ConnectorProfile'

export const inspectProfileConnectors = async (
  profile: ConnectorProfile,
  definitions: ConnectorDefinition[],
  home: string,
  codexStdioTargets: ReadonlyMap<string, CodexStdioProbeTarget> = new Map(),
  listCodex: typeof runCodexMcpList = runCodexMcpList,
  probeStdio: typeof probeStdioMcp = probeStdioMcp,
): Promise<ReturnType<typeof readProfileConnectorStatus>> => {
  const cli = profile === 'codex' ? 'codex' : 'claude'
  const executable = resolveAgentCliExecutable(cli, home)
  let output: string
  try {
    output =
      profile === 'codex'
        ? await listCodex(executable)
        : await runClaudeMcpList(profile, home, executable)
  } catch {
    // One missing or broken client must not hide the other profiles.
    return definitions
      .filter(({ profiles }) => profiles.includes(profile))
      .map((definition) => ({
        id: definition.id,
        profile,
        status: 'failed' as const,
        criticality: definition.criticality,
        boundary: resolveConnectorBoundary(definition),
        summary: `${cli} mcp list could not run or failed`,
      }))
  }
  const results = readProfileConnectorStatus(output, profile, definitions)
  return profile === 'codex'
    ? applyCodexHttpProbes(
        await applyCodexStdioProbes(results, codexStdioTargets, probeStdio),
        definitions,
      )
    : results
}
