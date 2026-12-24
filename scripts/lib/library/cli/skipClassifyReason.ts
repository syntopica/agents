import { join } from 'node:path'
import type { PlanLoopStagesInput } from './types/PlanLoopStagesInput'

/** Why the Classify stage cannot run; nothing when it can. */
export const skipClassifyReason = ({
  dryRun,
  classifyCommand,
  learningDir,
}: PlanLoopStagesInput) => {
  if (dryRun)
    return 'dry runs never spend model quota. Run without --dry-run to classify.'
  if (classifyCommand === undefined)
    return (
      'no classifier configured. Set classifyCommand in ' +
      `${join(learningDir, 'loop-config.json')} or pass --classify-command.`
    )
  return undefined
}
