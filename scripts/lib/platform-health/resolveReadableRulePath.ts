import { promises as fs } from 'node:fs'
import { basename, dirname, join } from 'node:path'

/** Orca keeps the default Codex rules in each account home under this prefix. */
export const resolveReadableRulePath = async (
  path: string,
): Promise<string | undefined> => {
  const candidates = [
    path,
    ...(basename(path) === 'default.rules'
      ? [join(dirname(path), '_orca-global-default.rules')]
      : []),
  ]
  for (const candidate of candidates) {
    const readable = await fs
      .access(candidate)
      .then(() => true)
      .catch(() => false)
    if (readable) return candidate
  }
  return undefined
}
