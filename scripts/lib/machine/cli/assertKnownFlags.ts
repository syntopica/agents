import type { KnownFlags } from './types/KnownFlags'
import { unknownFlags } from './unknownFlags'

export const assertKnownFlags = (argv: string[], known: KnownFlags) => {
  const unknown = unknownFlags(argv, known)

  if (unknown.length > 0) {
    const accepted = [...known.switches, ...known.valued].join(' ')
    throw new Error(
      `unknown or incomplete argument ${unknown.join(', ')}; accepted: ${accepted}`,
    )
  }
}
