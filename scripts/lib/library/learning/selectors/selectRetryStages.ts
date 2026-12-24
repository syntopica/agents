import type { LoopStage } from '../../cli/types/LoopStage'

/**
 * The stages a retry repeats: from the first failed one on, because the later
 * ones read what it writes. Classify spends model quota, so it is repeated only
 * when it failed itself or when its requests were not observed.
 */
export const selectRetryStages = (stages: LoopStage[], failed: string[]) => {
  const first = stages.findIndex(({ name }) => failed.includes(name))
  const classify = failed.includes('Classify') || failed.includes('Observe')

  return stages.filter(
    ({ name }, index) =>
      first !== -1 && index >= first && (classify || name !== 'Classify'),
  )
}
