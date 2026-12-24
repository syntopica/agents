import { connectorExitCode } from './connectorExitCode'
import { resolveCodexStdioProbeTargets } from './resolveCodexStdioProbeTargets'
import { resolveConnectorProfiles } from './resolveConnectorProfiles'
import type { ConnectorDoctorInput } from './types/ConnectorDoctorInput'
import type { ConnectorDoctorResult } from './types/ConnectorDoctorResult'

export const runConnectorDoctor = async (
  input: ConnectorDoctorInput,
): Promise<ConnectorDoctorResult> => {
  const { parsed } = input
  if (!parsed.ok) {
    return { exitCode: 2, output: { ok: false, errors: parsed.errors } }
  }
  if (!input.parsedMcp.ok) {
    return {
      exitCode: 2,
      output: { ok: false, errors: ['MCP manifest is missing or invalid'] },
    }
  }
  const profiles = resolveConnectorProfiles(input.requestedProfile)
  const codex = resolveCodexStdioProbeTargets(
    profiles.includes('codex') ? parsed.manifest.connectors : [],
    input.parsedMcp.manifest,
    input.env,
  )
  const results = (
    await Promise.all(
      profiles.map((profile) =>
        input.inspect(
          profile,
          parsed.manifest.connectors,
          input.home,
          codex.targets,
        ),
      ),
    )
  )
    .flat()
    .map((result) => {
      const error =
        result.profile === 'codex' ? codex.errors.get(result.id) : undefined
      return error === undefined
        ? result
        : { ...result, status: 'failed' as const, summary: error }
    })
  const exitCode = connectorExitCode(results)
  return { exitCode, output: { ok: exitCode === 0, connectors: results } }
}
