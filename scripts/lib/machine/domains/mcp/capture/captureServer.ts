import { hasSameShape } from '../hasSameShape'
import { serverEnvForTarget } from '../serverEnvForTarget'
import type { McpCaptureRefusal } from '../types/McpCaptureRefusal'
import type { McpServer } from '../types/McpServer'
import { toCapturedServer } from './toCapturedServer'
import { toLiveServer } from './toLiveServer'
import { toRecord } from './toRecord'
import { toSharedDefinition } from './toSharedDefinition'
import type { CapturedServer } from './types/CapturedServer'
import type { CaptureServerInput } from './types/CaptureServerInput'

/**
 * One definition for a server read from every client that has it. The manifest
 * cannot hold two, so clients that disagree are refused, not guessed at.
 */
export const captureServer = ({
  name,
  targets,
  state,
  declared,
}: CaptureServerInput): CapturedServer => {
  const refused: McpCaptureRefusal[] = []
  const captured = targets.map((target) =>
    toCapturedServer({
      name,
      targets,
      live: toLiveServer({
        live: toRecord(state.byTarget[target][name]),
        target,
      }),
      declared:
        declared === undefined
          ? undefined
          : { ...declared, env: serverEnvForTarget(declared, target) },
      refused,
    }),
  )
  const definitions = captured.map((server) => toSharedDefinition(server))

  if (
    refused.length === 0 &&
    !definitions.every((entry) => hasSameShape(entry, definitions[0]))
  ) {
    refused.push({
      server: name,
      field: 'targets',
      reason: `its definition is not the same on ${targets.join(', ')}`,
    })
  }

  return {
    server: Object.assign({}, ...captured) as McpServer,
    refused: [
      ...new Map(refused.map((entry) => [entry.field, entry])).values(),
    ],
  }
}
