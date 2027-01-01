import { plan } from './plan'
import { planSharedSettings } from './planSharedSettings'
import { read } from './read'
import { toRealPath } from './toRealPath'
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
    const input = { manifest: parsed.manifest, state: await read(paths) }
    const personal = await toRealPath(paths.settings['claude-personal'])
    const secondary = await toRealPath(paths.settings['claude-secondary'])
    return personal === secondary
      ? planSharedSettings(input)
      : { ok: true, changes: plan(input) }
  } catch (error) {
    return { ok: false, status: 'failed', messages: [(error as Error).message] }
  }
}
