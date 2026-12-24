import { join } from 'node:path'
import { skipClassifyReason } from './skipClassifyReason'
import type { LoopStage } from './types/LoopStage'
import type { PlanLoopStagesInput } from './types/PlanLoopStagesInput'

/** The stages of one loop run in order; each one reads what those before wrote. */
export const planLoopStages = (input: PlanLoopStagesInput): LoopStage[] => {
  const { learningDir, dryRun, classifyCommand, hasProcedures } = input
  const dry = dryRun ? ['--dry-run'] : []
  const learning = ['--learning', learningDir, ...dry]
  const unclassified = skipClassifyReason(input)

  return [
    { name: 'Observe', bin: 'run-library-observe.ts', args: learning },
    {
      name: 'Observe codex',
      bin: 'run-library-observe-codex.ts',
      args: learning,
    },
    {
      name: 'Classify',
      bin: 'run-library-classify.ts',
      args: ['--learning', learningDir, '--command', classifyCommand ?? ''],
      ...(unclassified === undefined ? {} : { skipped: unclassified }),
    },
    { name: 'Triggers', bin: 'run-library-triggers.ts', args: learning },
    {
      name: 'Router audit',
      bin: 'run-library-router-audit.ts',
      args: learning,
    },
    {
      name: 'Propose',
      bin: 'run-library-propose.ts',
      args: ['--procedures', join(learningDir, 'procedures.json')],
      ...(unclassified === undefined || hasProcedures
        ? {}
        : { skipped: 'Classify has not written any procedures yet.' }),
    },
    { name: 'Auto-park', bin: 'run-library-auto.ts', args: dry },
    { name: 'Descriptions', bin: 'run-library-describe.ts', args: [] },
  ]
}
