export interface LoopStage {
  name: string
  /** The entry point under `scripts/bin`. */
  bin: string
  args: string[]
  /** Why this run leaves the stage out. */
  skipped?: string
}
