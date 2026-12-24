import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const GUIDANCE_SYNC_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run', '--accept-published'],
  valued: [
    '--home',
    '--config',
    '--canonical-dir',
    '--state-dir',
    '--rules-inventory',
    '--proposal-output',
    '--apply-proposal',
    '--proposal-sha256',
  ],
}
