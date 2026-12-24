import { join } from 'node:path'
import { runBinStage } from './runBinStage'
import type { LoopStage } from './types/LoopStage'
import type { StageResult } from './types/StageResult'

export const runLoopStage = async ({
  name,
  bin,
  args,
  skipped,
}: LoopStage): Promise<StageResult> =>
  skipped === undefined
    ? runBinStage(name, join(process.cwd(), 'scripts', 'bin', bin), args)
    : { name, ok: true, output: `skipped: ${skipped}` }
