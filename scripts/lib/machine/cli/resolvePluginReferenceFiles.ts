import { dirname, join } from 'node:path'
import { PLUGIN_PROFILES } from '../domains/plugins/PLUGIN_PROFILES'
import { resolveClaudeSettingsPaths } from './resolveClaudeSettingsPaths'
import { resolveTargetPaths } from './resolveTargetPaths'

/**
 * User-level files that can name a plugin cache path. `settings.local.json`
 * and `.claude.json` are included because a `statusLine` or hook written by a
 * third-party tool lands in whichever of them that tool owns; project-scoped
 * settings inside a repository are deliberately out of reach, which is why
 * version pruning stays a report rather than an action.
 */
export const resolvePluginReferenceFiles = (
  home: string,
  env: NodeJS.ProcessEnv,
): string[] => {
  const settings = resolveClaudeSettingsPaths(home, env)
  const state = resolveTargetPaths(home, env)

  return PLUGIN_PROFILES.flatMap((profile) => [
    settings[profile],
    join(dirname(settings[profile]), 'settings.local.json'),
    state[profile],
  ])
}
