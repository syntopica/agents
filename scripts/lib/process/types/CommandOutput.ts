export interface CommandOutput {
  stdout: string
  /** Both streams in the order they arrived. */
  output: string
  exitCode: number | null
  timedOut: boolean
}
