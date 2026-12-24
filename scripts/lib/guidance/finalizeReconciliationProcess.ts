import type { ChildProcessWithoutNullStreams } from 'node:child_process'

/** `failure` is what the run already failed with; a failed cleanup must not hide it. */
export const finalizeReconciliationProcess = async (
  child: Pick<ChildProcessWithoutNullStreams, 'stdin' | 'stdout' | 'stderr'>,
  termination: Promise<void>,
  failure?: Error,
): Promise<void> => {
  const problem = await termination.then(
    () => undefined,
    (error: unknown) => error as NodeJS.ErrnoException,
  )
  child.stdin.destroy()
  child.stdout.destroy()
  child.stderr.destroy()
  if (problem === undefined) return
  // Only the code: the native text can hold private details.
  const original = failure === undefined ? '' : `; ${failure.message}`
  throw new Error(
    `agent process group cleanup could not be confirmed (${problem.code ?? 'still running'})${original}`,
  )
}
