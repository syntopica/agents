import type { PluginsState } from './types/PluginsState'

/** The CLI enables a plugin in the profile it installs it from, the default. */
export const toStateAfterInstall = (
  id: string,
  state: PluginsState,
): PluginsState => ({
  ...state,
  enabledByProfile: {
    ...state.enabledByProfile,
    'claude-personal': {
      ...state.enabledByProfile['claude-personal'],
      [id]: true,
    },
  },
})
