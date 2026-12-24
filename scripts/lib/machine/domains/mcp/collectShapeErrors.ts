import { isRecord } from '../../../guidance/isRecord'
import { collectUnknownKeyErrors } from '../../schemas/collectUnknownKeyErrors'
import { collectOverrideErrors } from './collectOverrideErrors'
import { MCP_SERVER_KEYS } from './constants/MCP_SERVER_KEYS'

/** Wrong containers: the other checks walk into these fields. */
export const collectShapeErrors = (
  name: string,
  server: Record<string, unknown>,
): string[] => {
  const errors = collectUnknownKeyErrors(name, server, MCP_SERVER_KEYS)
  const { args, disabled, target_overrides: overrides } = server

  if (args !== undefined && !Array.isArray(args)) {
    errors.push(`${name}: args must be an array`)
  }
  if (disabled !== undefined && typeof disabled !== 'boolean') {
    errors.push(`${name}: disabled must be a boolean`)
  }
  for (const field of ['env', 'headers', 'target_overrides']) {
    if (server[field] !== undefined && !isRecord(server[field])) {
      errors.push(`${name}: ${field} must be an object`)
    }
  }
  if (isRecord(overrides)) {
    errors.push(
      ...Object.entries(overrides).flatMap(([target, override]) =>
        collectOverrideErrors(name, target, override),
      ),
    )
  }

  return errors
}
