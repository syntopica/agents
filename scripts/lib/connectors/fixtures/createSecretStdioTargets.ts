/** Probe targets whose command and arguments must never reach the output. */
export const createSecretStdioTargets = () =>
  new Map([
    [
      'strict-mcp',
      {
        command: 'secret-command',
        args: ['secret-argument'],
        timeoutMs: 1_000,
      },
    ],
  ])
