import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const LIBRARY_ROUTER_AUDIT_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run'],
  valued: ['--library', '--learning', '--target', '--router', '--expectations'],
}
