import { isSecretReference } from '../../../secrets/isSecretReference'
import type { McpValue } from '../types/McpValue'
import type { ToCapturedValuesInput } from './types/ToCapturedValuesInput'

export const toCapturedValues = ({
  server,
  field,
  live,
  declared,
  refused,
}: ToCapturedValuesInput): Record<string, McpValue> => {
  const captured: Record<string, McpValue> = {}

  for (const key of Object.keys(live).toSorted((left, right) =>
    left.localeCompare(right),
  )) {
    const reference = declared?.[key]

    // A literal the manifest already holds is no news; any other live value is.
    if (
      reference !== undefined &&
      (isSecretReference(reference) || reference === live[key])
    ) {
      captured[key] = reference
      continue
    }

    refused.push({
      server,
      field: `${field}.${key}`,
      reason:
        'the tracked manifest declares neither this value nor an environment reference for this key',
    })
  }

  return captured
}
