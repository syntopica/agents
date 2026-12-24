import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_AUTO_FLAGS: KnownFlags = {
  switches: ['--dry-run'],
  valued: ['--library', '--target', '--date', '--idle-days'],
}
