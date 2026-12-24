import { promises as fs } from 'node:fs'
import { join } from 'node:path'

/** Every session file, plain or compressed; one session can have both. */
export const listRolloutFiles = async (root: string) => {
  const files: string[] = []

  const walk = async (dir: string, depth: number) => {
    if (depth > 5) {
      return
    }

    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      const path = join(dir, entry.name)

      if (entry.isDirectory()) {
        await walk(path, depth + 1)
        continue
      }

      if (/\.jsonl(?:\.zst)?$/.test(entry.name)) {
        files.push(path)
      }
    }
  }

  await walk(root, 0)

  return files
}
