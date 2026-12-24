/**
 * Turns the signals that would end this process into an abort, so `run` can
 * clean up what it started. A run that finished anyway still counts as
 * interrupted.
 */
export const runInterruptible = async <T>(
  run: (interruption: AbortSignal) => Promise<T>,
): Promise<T> => {
  const controller = new AbortController()
  const interrupt = (signal: NodeJS.Signals): void => {
    controller.abort(new Error(`guidance run interrupted by ${signal}`))
  }
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const
  for (const signal of signals) process.on(signal, interrupt)
  try {
    const result = await run(controller.signal)
    controller.signal.throwIfAborted()
    return result
  } finally {
    for (const signal of signals) process.off(signal, interrupt)
  }
}
