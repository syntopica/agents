export type LinkOutcome =
  | { kind: 'created' }
  | { kind: 'unchanged' }
  | { kind: 'foreign'; message: string }
