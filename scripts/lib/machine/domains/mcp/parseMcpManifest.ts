import { isRecord } from '../../../guidance/isRecord'
import { collectServerErrors } from './collectServerErrors'
import type { McpManifest } from './types/McpManifest'
import type { ParseResult } from './types/ParseResult'

export const parseMcpManifest = (raw: unknown): ParseResult => {
  if (!isRecord(raw)) {
    return { ok: false, errors: ['manifest must be an object'] }
  }

  const servers = raw['servers']
  if (!isRecord(servers)) {
    return { ok: false, errors: ['manifest.servers must be an object'] }
  }

  const errors = Object.entries(servers).flatMap(([name, server]) =>
    collectServerErrors(name, server),
  )

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, manifest: raw as unknown as McpManifest }
}
