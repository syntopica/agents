import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { DIST_DIR } from '../../constants/DIST_DIR'
import { readDeclaredHookNames } from './readDeclaredHookNames'
import type { FindUnreachableHooksBuilt } from './types/FindUnreachableHooksBuilt'
import type { FindUnreachableHooksPluginName } from './types/FindUnreachableHooksPluginName'
import type { FindUnreachableHooksSettings } from './types/FindUnreachableHooksSettings'

/**
 * Find hooks this repo declares that nothing live would ever invoke.
 *
 * A hook can be perfectly correct and still never run: hooks reach Claude Code
 * only through an installed plugin or an entry in settings.json, and neither is
 * implied by the file existing. That gap hid a dead SessionStart hook in this
 * repo indefinitely, so it is now checked.
 *
 * @param {string} home - Home directory whose Claude Code settings are read.
 * @param {string} distDir - Build output holding the plugin.
 * @returns {string[]} - Script basenames declared in hooks.json but not reachable.
 *   Empty when every declared hook is registered, or when no live config exists
 *   to check against (CI).
 */
export const findUnreachableHooks = (
  home = process.env['HOME'] ?? '',
  distDir = DIST_DIR,
): string[] => {
  const settingsPath = path.join(home, '.claude/settings.json')
  if (!existsSync(settingsPath)) return []

  const settings = JSON.parse(
    readFileSync(settingsPath, 'utf8'),
  ) as FindUnreachableHooksSettings

  const registered = JSON.stringify(settings.hooks ?? {})

  // Match the plugin by its manifest name. Substring-matching the repo path would
  // be satisfied by any hook registered from a checkout of this repo, which makes
  // the check pass for the very reason it should fail.
  const pluginDir = path.join(distDir, 'plugins/claude')
  const manifestPath = path.join(pluginDir, '.claude-plugin/plugin.json')
  const pluginName = existsSync(manifestPath)
    ? (
        JSON.parse(
          readFileSync(manifestPath, 'utf8'),
        ) as FindUnreachableHooksPluginName
      ).name
    : undefined

  const pluginEnabled = Object.entries(settings.enabledPlugins ?? {}).some(
    ([key, on]) => on && key.split('@')[0] === pluginName,
  )
  // An enabled plugin runs only what it declares under `hooks`: with the events
  // at the top level Claude Code refuses the whole plugin.
  const pluginHooks = pluginEnabled
    ? JSON.stringify(
        (
          JSON.parse(
            readFileSync(path.join(pluginDir, 'hooks/hooks.json'), 'utf8'),
          ) as FindUnreachableHooksBuilt
        ).hooks ?? {},
      )
    : ''

  // Every other hook must be registered by name in the settings' own hooks.
  return readDeclaredHookNames().filter(
    (name) => !registered.includes(name) && !pluginHooks.includes(name),
  )
}
