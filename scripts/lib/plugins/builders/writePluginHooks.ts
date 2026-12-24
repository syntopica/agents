import { readFile, writeFile } from 'node:fs/promises'
import type { HookEvents } from '../types/HookEvents'

/**
 * Rewrite a copied hooks.json, a bare map of events, in the shape Claude Code
 * loads from a plugin: the events under a `hooks` key, each command quoted so
 * that a plugin path with a space still runs.
 */
export const writePluginHooks = async (hooksPath: string): Promise<void> => {
  const events = JSON.parse(await readFile(hooksPath, 'utf8')) as HookEvents
  const hooks = Object.fromEntries(
    Object.entries(events).map(([event, matchers]) => [
      event,
      matchers.map((matcher) => ({
        ...matcher,
        hooks: matcher.hooks.map((hook) => ({
          ...hook,
          command: `"${hook.command}"`,
        })),
      })),
    ]),
  )
  await writeFile(hooksPath, `${JSON.stringify({ hooks }, null, 2)}\n`, 'utf8')
}
