import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_CURATE_FLAGS: KnownFlags = {
  switches: ['--dry-run'],
  valued: ['--library', '--skill', '--state', '--reason', '--date'],
}
