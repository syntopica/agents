import { existsSync, readFileSync } from 'node:fs'
import { RTK_WRAPPER } from './constants/RTK_WRAPPER'
import type { FindUnwrappedRtkHooksSettings } from './types/FindUnwrappedRtkHooksSettings'

/**
 * Find PreToolUse hooks that run `rtk hook claude` without the auto-mode wrapper.
 *
 * A bare rtk hook rewrites tool input, and auto mode denies calls whose input a
 * hook rewrote. The wrapper stays silent outside the permission modes where
 * rewriting is safe, so settings must never register rtk directly.
 *
 * @param {string} settingsPath - Claude settings file to inspect.
 * @returns {string[]} - One message per offending command. Empty when the file
 *   is absent or every rtk hook goes through the wrapper.
 */
export const findUnwrappedRtkHooks = (settingsPath: string): string[] => {
  if (!existsSync(settingsPath)) return []
  const settings = JSON.parse(
    readFileSync(settingsPath, 'utf8'),
  ) as FindUnwrappedRtkHooksSettings
  const commands = (settings.hooks?.PreToolUse ?? []).flatMap((entry) =>
    (entry.hooks ?? []).map((hook) => hook.command ?? ''),
  )
  return commands
    .filter((command) => /\brtk\s+hook\b/.test(command))
    .filter((command) => !command.includes(RTK_WRAPPER))
    .map(
      (command) =>
        `PreToolUse hook "${command}" runs rtk without ${RTK_WRAPPER}; auto mode denies calls whose input a hook rewrote. Register it as: bash <hooks dir>/${RTK_WRAPPER} rtk hook claude`,
    )
}
