import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_TRIGGERS_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run'],
  valued: ['--library', '--learning', '--transcripts'],
}
