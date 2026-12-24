export interface PlanLoopStagesInput {
  learningDir: string
  dryRun: boolean
  classifyCommand: string | undefined
  /** Whether an earlier run left procedures for Propose to read. */
  hasProcedures: boolean
}
