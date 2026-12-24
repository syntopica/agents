import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { readAliasedGuidanceFlag } from '../lib/guidance/cli/readAliasedGuidanceFlag'
import { readGuidanceCodexDir } from '../lib/guidance/cli/readGuidanceCodexDir'
import { readGuidanceFlag } from '../lib/guidance/cli/readGuidanceFlag'
import { guidanceDoctor } from '../lib/guidance/guidanceDoctor'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { GUIDANCE_DOCTOR_FLAGS } from './constants/GUIDANCE_DOCTOR_FLAGS'

export const main = async (): Promise<void> => {
  assertKnownFlags(process.argv, GUIDANCE_DOCTOR_FLAGS)
  const home = readGuidanceFlag(process.argv, '--home') ?? homedir()
  const canonicalDir =
    readAliasedGuidanceFlag(process.argv, '--config', '--canonical-dir') ??
    join(home, '.config', 'rocket-agents', 'agent-guidance')
  const stateDir =
    readGuidanceFlag(process.argv, '--state-dir') ??
    join(home, '.local', 'state', 'rocket-agents', 'guidance', 'default')
  const report = await guidanceDoctor({
    home: resolve(home),
    ...readGuidanceCodexDir(process.argv, process.env),
    canonicalDir: resolve(canonicalDir),
    stateDir: resolve(stateDir),
  })
  console.log(JSON.stringify(report, null, 2))
  if (!report.ok) process.exitCode = 1
}
