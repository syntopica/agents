import type { HookEvents } from '../types/HookEvents'

/**
 * Render a source hooks.json, a bare map of events, in the shape Claude Code
 * loads from a plugin: the events under a `hooks` key, each command quoted so
 * that a plugin path with a space still runs.
 */
export const renderPluginHooks = (source: string): string => {
  const events = JSON.parse(source) as HookEvents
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
  return `${JSON.stringify({ hooks }, null, 2)}\n`
}
