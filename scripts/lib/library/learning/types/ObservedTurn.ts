export interface ObservedTurn {
  text: string
  invokedSkill?: string
  /** The person typed the command, so no earlier request triggered it. */
  typed?: true
}
