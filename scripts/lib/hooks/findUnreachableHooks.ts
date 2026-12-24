import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DIST_DIR } from '../../constants/DIST_DIR'
import type { FindUnreachableHooksBuilt } from './types/FindUnreachableHooksBuilt'
import type { FindUnreachableHooksDeclared } from './types/FindUnreachableHooksDeclared'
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
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const declared = JSON.parse(
    readFileSync(path.join(repoRoot, 'src/hooks/hooks.json'), 'utf8'),
  ) as Record<string, FindUnreachableHooksDeclared[]>

  const names = new Set<string>()
  for (const entries of Object.values(declared)) {
    for (const entry of entries) {
      for (const hook of entry.hooks ?? []) {
        const command = hook.command
        if (command) names.add(path.basename(command))
      }
    }
  }

  const settingsPath = path.join(home, '.claude/settings.json')
  if (!existsSync(settingsPath)) return []

  const settingsRaw = readFileSync(settingsPath, 'utf8')
  const settings = JSON.parse(settingsRaw) as FindUnreachableHooksSettings

  // Match the plugin by its manifest name. Substring-matching the repo path would
  // be satisfied by any hook registered from a checkout of this repo, which makes
  // the check pass for the very reason it should fail.
  const pluginDir = path.join(distDir, 'plugins/claude')
  const pluginName = (
    JSON.parse(
      readFileSync(path.join(pluginDir, '.claude-plugin/plugin.json'), 'utf8'),
    ) as FindUnreachableHooksPluginName
  ).name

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

  // Every other hook must be registered by name somewhere in settings.
  return [...names].filter(
    (name) => !settingsRaw.includes(name) && !pluginHooks.includes(name),
  )
}
