import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import { toTomlStatements } from './toTomlStatements'
import type { CodexServerKey } from './types/CodexServerKey'

/** The statements of every `[mcp_servers.<name>]` table, without its sub-tables. */
export const readCodexServerKeys = (contents: string) => {
  const servers = new Map<string, CodexServerKey[]>()
  let current: CodexServerKey[] | undefined
  let comments: string[] = []

  for (const statement of toTomlStatements(contents)) {
    const trimmed = statement.trim()

    if (trimmed.startsWith('#')) {
      comments.push(statement)
      continue
    }
    if (trimmed.startsWith('[')) {
      const [, name, table] = CODEX_SECTION_PATTERN.exec(trimmed) ?? []
      current = undefined
      if (name !== undefined && table === undefined) {
        current = servers.get(name) ?? []
        servers.set(name, current)
      }
    } else if (trimmed !== '') {
      current?.push({
        key: /^["']?([\w-]+)/u.exec(trimmed)?.[1] ?? trimmed,
        text: [...comments, statement].join('\n'),
      })
    }
    comments = []
  }

  return servers
}
