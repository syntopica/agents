import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_SEED_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run'],
  valued: ['--library', '--rules'],
}
