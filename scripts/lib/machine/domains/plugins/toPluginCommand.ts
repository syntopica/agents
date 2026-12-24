import { dirname } from 'node:path'
import { toMarketplaceArgument } from './toMarketplaceArgument'
import type { PluginChange } from './types/PluginChange'
import type { PluginCommand } from './types/PluginCommand'
import type { PluginsPaths } from './types/PluginsPaths'

/**
 * Maps a planned change to the claude CLI invocation that performs it. The CLI
 * owns the cache and marketplace state, so apply never edits those files by
 * hand. A pin returns undefined: the CLI cannot install a specific version, so
 * version drift stays a manual action.
 *
 * The default profile (~/.claude.json) runs with CLAUDE_CONFIG_DIR unset:
 * pinning it to ~/.claude starts a third, empty profile, and inheriting it
 * would install into the profile that started this command.
 */
export const toPluginCommand = (
  change: PluginChange,
  paths: PluginsPaths,
): PluginCommand | undefined => {
  if (change.operation === 'add-marketplace') {
    return {
      argv: [
        'claude',
        'plugin',
        'marketplace',
        'add',
        toMarketplaceArgument(change.detail),
      ],
      env: { CLAUDE_CONFIG_DIR: undefined },
    }
  }

  if (change.operation === 'install') {
    return {
      argv: [
        'claude',
        'plugin',
        'install',
        '--scope',
        'user',
        '--yes',
        change.id,
      ],
      env: { CLAUDE_CONFIG_DIR: undefined },
    }
  }

  if (change.operation === 'remove') {
    return {
      argv: ['claude', 'plugin', 'uninstall', '--scope', 'user', change.id],
      env: { CLAUDE_CONFIG_DIR: undefined },
    }
  }

  if (change.operation === 'enable' || change.operation === 'disable') {
    if (change.profile === undefined) {
      return undefined
    }

    return {
      argv: [
        'claude',
        'plugin',
        change.operation,
        '--scope',
        'user',
        change.id,
      ],
      env: {
        CLAUDE_CONFIG_DIR:
          change.profile === 'claude-personal'
            ? undefined
            : dirname(paths.settings[change.profile]),
      },
    }
  }

  return undefined
}
