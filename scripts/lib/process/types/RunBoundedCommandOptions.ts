export interface RunBoundedCommandOptions {
  command: string
  args: string[]
  env: NodeJS.ProcessEnv
  timeoutMs: number
}
