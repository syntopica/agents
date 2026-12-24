import type { ObservedTurn } from './types/ObservedTurn'

export const countInvokedSkills = (turns: ObservedTurn[]) => {
  const counts: Record<string, number> = {}

  for (const { invokedSkill } of turns) {
    if (invokedSkill !== undefined) {
      counts[invokedSkill] = (counts[invokedSkill] ?? 0) + 1
    }
  }

  return counts
}
