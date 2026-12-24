export interface CodexStdioProbeTarget {
  command: string
  args: string[]
  timeoutMs: number | undefined
  env?: Record<string, string>
}
