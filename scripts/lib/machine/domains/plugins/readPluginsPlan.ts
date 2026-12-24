import { plan } from './plan'
import { read } from './read'
import type { PluginsPlan } from './types/PluginsPlan'
import type { ReadPluginsPlanInput } from './types/ReadPluginsPlanInput'

/**
 * A missing manifest is skipped rather than failed: the values live in the
 * private dotfiles repo, so a public checkout legitimately has none. State that
 * exists and cannot be read fails the domain: planned from an empty state, it
 * would look like a machine with nothing installed.
 */
export const readPluginsPlan = async ({
  parsed,
  paths,
}: ReadPluginsPlanInput): Promise<PluginsPlan> => {
  if (parsed === undefined) {
    return {
      ok: false,
      status: 'skipped',
      messages: ['no plugins.json in the instance directory'],
    }
  }

  if (!parsed.ok) {
    return { ok: false, status: 'failed', messages: parsed.errors }
  }

  try {
    const state = await read(paths)
    return { ok: true, changes: plan({ manifest: parsed.manifest, state }) }
  } catch (error) {
    return { ok: false, status: 'failed', messages: [(error as Error).message] }
  }
}
