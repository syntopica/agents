import type { KnownFlags } from '../../lib/machine/cli/types/KnownFlags'

export const GUIDANCE_DOCTOR_FLAGS: KnownFlags = {
  switches: ['--json'],
  valued: ['--home', '--config', '--canonical-dir', '--state-dir'],
}
