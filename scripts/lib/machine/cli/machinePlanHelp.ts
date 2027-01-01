export const machinePlanHelp = (command: 'diff' | 'apply'): string =>
  [
    `Usage: pnpm run machine:${command} -- [--instance DIR] [--profile full|lite] [--domain NAME]... [--json]${command === 'apply' ? ' [--prune-cache]' : ''}`,
    command === 'diff'
      ? 'Preview changes without modifying the machine.'
      : 'Apply the selected domains. Preview with machine:diff first. --prune-cache removes unused plugin cache entries.',
    'Without --domain the whole profile is selected. Use --domain plugins for plugins alone.',
    'Profiles sharing settings.json need matching plugin flags. Each enable or disable runs once.',
  ].join('\n')
