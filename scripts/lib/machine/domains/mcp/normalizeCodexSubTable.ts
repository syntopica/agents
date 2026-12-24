import { parseTomlInlineTable } from './parseTomlInlineTable'
import { parseTomlScalar } from './parseTomlScalar'

export const normalizeCodexSubTable = (
  record: Record<string, string>,
  table: string,
) => {
  const normalized = parseTomlInlineTable(record[table] ?? '')
  const prefix = `${table}.`

  for (const [key, value] of Object.entries(record)) {
    if (key.startsWith(prefix)) {
      normalized[key.slice(prefix.length)] = parseTomlScalar(value)
    }
  }

  return Object.keys(normalized).length === 0 ? undefined : normalized
}
