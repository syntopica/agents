import { readdir } from 'node:fs/promises'
import { CODEX_DATABASES } from './constants/CODEX_DATABASES'

/** The known databases, present or not, and any other a newer Codex created. */
export const listCodexDatabases = async (
  codexDir: string,
): Promise<string[]> => {
  const found = await readdir(codexDir).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  })
  return [
    ...new Set([
      ...CODEX_DATABASES,
      ...found.filter((name) => name.endsWith('.sqlite')),
    ]),
  ]
}
