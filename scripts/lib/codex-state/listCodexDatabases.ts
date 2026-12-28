import { CODEX_DATABASES } from './constants/CODEX_DATABASES'
import { listNestedDatabases } from './listNestedDatabases'

/** The known databases, present or not, and any other under the Codex home. */
export const listCodexDatabases = async (
  codexDir: string,
): Promise<string[]> => [
  ...new Set([
    ...CODEX_DATABASES,
    ...(await listNestedDatabases(codexDir, '')),
  ]),
]
