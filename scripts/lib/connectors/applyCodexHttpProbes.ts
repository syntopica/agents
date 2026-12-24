import { probeHttpMcp } from './probeHttpMcp'
import type { ConnectorDefinition } from './types/ConnectorDefinition'
import type { ProfileConnectorResult } from './types/ProfileConnectorResult'

/**
 * `codex mcp list` says that a server is enabled, not that it answers. The
 * request carries no credentials, so a refused one still proves the endpoint is
 * up and says nothing about the sign-in Codex holds.
 */
export const applyCodexHttpProbes = async (
  results: ProfileConnectorResult[],
  definitions: ConnectorDefinition[],
  probe: typeof probeHttpMcp = probeHttpMcp,
): Promise<ProfileConnectorResult[]> =>
  Promise.all(
    results.map(async (result) => {
      const definition = definitions.find(({ id }) => id === result.id)
      if (
        result.status !== 'healthy' ||
        definition?.probe !== 'http-mcp' ||
        definition.endpoint === undefined
      )
        return result

      const probed = await probe(definition.endpoint)
      return probed.status === 'auth-required'
        ? {
            ...result,
            summary: 'server enabled; endpoint answers, sign-in not checked',
          }
        : { ...result, status: probed.status, summary: probed.summary }
    }),
  )
