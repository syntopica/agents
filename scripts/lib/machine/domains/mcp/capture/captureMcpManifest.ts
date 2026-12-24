import type { McpCapture } from '../types/McpCapture'
import type { McpCaptureRefusal } from '../types/McpCaptureRefusal'
import type { McpServer } from '../types/McpServer'
import { captureServer } from './captureServer'
import { collectServerTargets } from './collectServerTargets'
import { isInstalledAsDeclared } from './isInstalledAsDeclared'
import type { CaptureMcpManifestInput } from './types/CaptureMcpManifestInput'

/**
 * A server that is installed as the manifest describes it is captured as that
 * description, which also holds what the clients do not: references, overrides
 * and home placeholders. A disabled one is installed nowhere and stays as well.
 */
export const captureMcpManifest = ({
  state,
  declared,
  env,
}: CaptureMcpManifestInput): McpCapture => {
  const installed = collectServerTargets(state)
  const servers: Record<string, McpServer> = Object.fromEntries(
    Object.entries(declared?.servers ?? {}).filter(
      ([name, server]) => server.disabled === true && !installed.has(name),
    ),
  )
  const refused: McpCaptureRefusal[] = []

  for (const [name, targets] of installed) {
    const definition = declared?.servers[name]
    const input = { name, targets, state, declared: definition }

    if (definition !== undefined && isInstalledAsDeclared({ ...input, env })) {
      servers[name] = definition
      continue
    }

    const captured = captureServer(input)
    refused.push(...captured.refused)
    if (captured.refused.length === 0) servers[name] = captured.server
  }

  return { manifest: { servers }, refused }
}
