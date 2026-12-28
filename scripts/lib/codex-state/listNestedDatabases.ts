import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

/** Every sqlite file below a folder, by its path inside it. */
export const listNestedDatabases = async (
  root: string,
  folder: string,
): Promise<string[]> => {
  const entries = await readdir(join(root, folder), {
    withFileTypes: true,
  }).catch((error: unknown) => {
    // Codex removes its temporary folders while this walks.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  })
  const found = await Promise.all(
    entries.map(async (entry) => {
      const path = join(folder, entry.name)
      if (entry.isDirectory()) return listNestedDatabases(root, path)
      return entry.name.endsWith('.sqlite') ? [path] : []
    }),
  )
  return found.flat()
}
