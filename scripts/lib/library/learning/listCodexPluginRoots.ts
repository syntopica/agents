import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { readFileOrEmpty } from '../../machine/files/readFileOrEmpty'
import type { PluginRoot } from './types/PluginRoot'

/** The enabled Codex plugins and every cached version of each one. */
export const listCodexPluginRoots = async (
  codexHome: string,
): Promise<PluginRoot[]> => {
  const config = await readFileOrEmpty(join(codexHome, 'config.toml'))
  const declared = config.matchAll(/^\[plugins\."([^"@]+)@([^"]+)"\]([^[]*)/gm)
  const roots = await Promise.all(
    [...declared].map(async ([, name = '', market = '', settings = '']) => {
      if (/^enabled\s*=\s*false/m.test(settings)) return []
      const cache = join(codexHome, 'plugins', 'cache', market, name)
      const versions = await fs.readdir(cache).catch(() => [])
      return versions.map((version) => ({ name, root: join(cache, version) }))
    }),
  )
  return roots.flat()
}
