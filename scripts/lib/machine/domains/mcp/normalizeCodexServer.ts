import { normalizeCodexSubTable } from './normalizeCodexSubTable'
import { parseTomlArray } from './parseTomlArray'
import { parseTomlScalar } from './parseTomlScalar'
import type { NormalizedCodexServer } from './types/NormalizedCodexServer'

export const normalizeCodexServer = (
  record: Record<string, string>,
): NormalizedCodexServer => {
  const normalized: NormalizedCodexServer = {}

  if (record['command'] !== undefined) {
    normalized.command = parseTomlScalar(record['command'])
  }

  if (record['args'] !== undefined) {
    normalized.args = parseTomlArray(record['args'])
  }

  if (record['url'] !== undefined) {
    normalized.url = parseTomlScalar(record['url'])
  }

  if (record['http_headers_helper'] !== undefined) {
    normalized.http_headers_helper = parseTomlScalar(
      record['http_headers_helper'],
    )
  }

  if (record['startup_timeout_sec'] !== undefined) {
    normalized.startup_timeout_sec = Number(
      parseTomlScalar(record['startup_timeout_sec']),
    )
  }

  if (record['required'] !== undefined) {
    normalized.required = parseTomlScalar(record['required']) === 'true'
  }

  if (record['default_tools_approval_mode'] !== undefined) {
    normalized.default_tools_approval_mode = parseTomlScalar(
      record['default_tools_approval_mode'],
    )
  }

  const httpHeaders = normalizeCodexSubTable(record, 'http_headers')
  if (httpHeaders !== undefined) {
    normalized.http_headers = httpHeaders
  }

  const environmentHeaders = normalizeCodexSubTable(record, 'env_http_headers')
  if (environmentHeaders !== undefined) {
    normalized.env_http_headers = environmentHeaders
  }

  const environment = normalizeCodexSubTable(record, 'env')
  if (environment !== undefined) {
    normalized.env = environment
  }

  return normalized
}
