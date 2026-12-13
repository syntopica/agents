import type { KnownFlags } from '../../machine/cli/types/KnownFlags'

export const LIBRARY_LINK_FLAGS: KnownFlags = {
  switches: ['--json', '--dry-run'],
  valued: ['--target', '--library', '--into'],
}
