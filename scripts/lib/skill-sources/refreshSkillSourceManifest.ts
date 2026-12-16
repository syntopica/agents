import { readFile, realpath, rename, writeFile } from 'node:fs/promises'
import { parseSkillSourceManifest } from './parseSkillSourceManifest'
import { planSkillSourceRepins } from './planSkillSourceRepins'
import { repinSkillSourceManifestText } from './repinSkillSourceManifestText'
import type { SkillSourceRepin } from './types/SkillSourceRepin'

/**
 * Repins every source in the manifest file to its upstream HEAD and returns
 * one description per moved source. Every HEAD and every diff is read before
 * the file is replaced, so a failure leaves the old manifest in place.
 */
export const refreshSkillSourceManifest = async (
  manifestPath: string,
  resolveHead: (source: string) => string | undefined,
  describe: (repin: SkillSourceRepin) => string,
): Promise<string[]> => {
  const path = await realpath(manifestPath)
  const text = await readFile(path, 'utf8')
  const parsed = parseSkillSourceManifest(JSON.parse(text) as unknown)
  if (!parsed.ok) throw new Error(parsed.errors.join('\n'))
  const repins = planSkillSourceRepins(parsed.manifest.sources, resolveHead)
  if (repins.length === 0) return []
  const descriptions = repins.map(describe)
  const repinned = repinSkillSourceManifestText(text, repins)
  const temporaryPath = `${path}.${String(process.pid)}.tmp`
  await writeFile(temporaryPath, repinned)
  await rename(temporaryPath, path)
  return descriptions
}
