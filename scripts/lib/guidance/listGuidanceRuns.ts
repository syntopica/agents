import { access, readdir } from 'node:fs/promises'
import { join } from 'node:path'

/** Runs that hold `marker`: `complete` when they finished, `manifest.json` when their snapshot did. */
export const listGuidanceRuns = async (
  runsDir: string,
  marker: 'complete' | 'manifest.json',
): Promise<string[]> => {
  try {
    const entries = await readdir(runsDir, { withFileTypes: true })
    const runs: string[] = []
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      try {
        await access(join(runsDir, entry.name, marker))
        runs.push(entry.name)
      } catch {
        /* Runs without the marker are not rollback candidates. */
      }
    }
    return runs.toSorted((left, right) => left.localeCompare(right))
  } catch {
    return []
  }
}
