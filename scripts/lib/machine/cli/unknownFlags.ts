import type { KnownFlags } from './types/KnownFlags'

// A dash-led token is always a flag, never a value, so `--into --help` fails too.
export const unknownFlags = (argv: string[], known: KnownFlags) =>
  argv.slice(2).flatMap((arg, index, args) => {
    if (!arg.startsWith('-')) {
      return known.valued.includes(args[index - 1] ?? '') ? [] : [arg]
    }
    if (known.switches.includes(arg)) {
      return []
    }
    if (!known.valued.includes(arg)) {
      return [arg]
    }
    const value = args[index + 1]
    return value === undefined || value.startsWith('-')
      ? [`${arg} (no value)`]
      : []
  })
