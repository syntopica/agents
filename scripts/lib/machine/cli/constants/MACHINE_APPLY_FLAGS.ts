import type { KnownFlags } from '../types/KnownFlags'

export const MACHINE_APPLY_FLAGS: KnownFlags = {
  switches: ['--json', '--prune-cache'],
  valued: ['--instance', '--profile', '--domain'],
}
