import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_LOOP_FLAGS: KnownFlags = {
  switches: ['--dry-run'],
  valued: ['--learning', '--if-due', '--classify-command'],
}
