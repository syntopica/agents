import { TYPED_COMMAND_PATTERN } from './constants/TYPED_COMMAND_PATTERN'
import { isMachineTurn } from './isMachineTurn'
import type { ObservedTurn } from './types/ObservedTurn'

/** Undefined for a turn the person did not write. */
export const toObservedUserTurn = (text: string): ObservedTurn | undefined => {
  const command = TYPED_COMMAND_PATTERN.exec(text)?.[1]
  if (command !== undefined) {
    return { text: '', invokedSkill: command, typed: true }
  }

  return text === '' || isMachineTurn(text) ? undefined : { text }
}
