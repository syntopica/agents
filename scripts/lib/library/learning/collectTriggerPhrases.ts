import { isContinuationPhrase } from './isContinuationPhrase'
import { mightCarrySecret } from './mightCarrySecret'
import type { ObservedTurn } from './types/ObservedTurn'

export const collectTriggerPhrases = (
  transcripts: ObservedTurn[][],
  maxLength: number,
) => {
  const phrases: Record<string, string[]> = {}
  for (const turns of transcripts) {
    let previous: string | undefined

    for (const turn of turns) {
      if (turn.invokedSkill === undefined) {
        previous = turn.text
        continue
      }

      if (turn.typed) {
        previous = undefined
        continue
      }

      if (
        previous === undefined ||
        previous.length > maxLength ||
        isContinuationPhrase(previous) ||
        mightCarrySecret(previous)
      ) {
        continue
      }

      const seen = (phrases[turn.invokedSkill] ??= [])

      if (!seen.includes(previous)) {
        seen.push(previous)
      }
    }
  }

  return phrases
}
