import { isRecord } from '../../../guidance/isRecord'
import { collectUnknownKeyErrors } from '../../schemas/collectUnknownKeyErrors'
import { MCP_OVERRIDE_KEYS } from './constants/MCP_OVERRIDE_KEYS'
import { isMcpTarget } from './isMcpTarget'

export const collectOverrideErrors = (
  name: string,
  target: string,
  override: unknown,
): string[] => {
  const location = `${name}: target_overrides.${target}`
  if (!isMcpTarget(target)) return [`${location} is not a known target`]
  if (!isRecord(override)) return [`${location} must be an object`]

  const errors = collectUnknownKeyErrors(location, override, MCP_OVERRIDE_KEYS)
  const { args_append: args, env } = override

  if (
    args !== undefined &&
    !(Array.isArray(args) && args.every((arg) => typeof arg === 'string'))
  ) {
    errors.push(`${location}.args_append must be an array of strings`)
  }
  if (env !== undefined && !isRecord(env)) {
    errors.push(`${location}.env must be an object`)
  }

  return errors
}
