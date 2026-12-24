import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_OBSERVE_CODEX_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run'],
  valued: ['--library', '--learning', '--sessions'],
}
