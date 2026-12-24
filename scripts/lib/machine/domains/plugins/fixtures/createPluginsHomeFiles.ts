/** The plugin state of a machine with one user-scoped plugin installed. */
export const createPluginsHomeFiles = (
  overrides: Record<string, string> = {},
): Record<string, string> => ({
  '.claude/plugins/known_marketplaces.json': JSON.stringify({
    official: {
      source: { source: 'github', repo: 'anthropics/claude-plugins-official' },
    },
  }),
  '.claude/plugins/installed_plugins.json': JSON.stringify({
    version: 2,
    plugins: {
      'alpha@official': [
        {
          scope: 'user',
          version: '1.0.0',
          installPath: '/cache/official/alpha/1.0.0',
        },
      ],
    },
  }),
  '.claude/plugins/cache/official/alpha/1.0.0/plugin.json': '{}',
  '.claude/settings.json': JSON.stringify({
    enabledPlugins: { 'alpha@official': true },
  }),
  ...overrides,
})
