import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { readAliasedGuidanceFlag } from '../lib/guidance/cli/readAliasedGuidanceFlag'
import { readGuidanceCodexDir } from '../lib/guidance/cli/readGuidanceCodexDir'
import { readGuidanceFlag } from '../lib/guidance/cli/readGuidanceFlag'
import { guidanceSync } from '../lib/guidance/guidanceSync'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { GUIDANCE_SYNC_FLAGS } from './constants/GUIDANCE_SYNC_FLAGS'

export const main = async (): Promise<void> => {
  assertKnownFlags(process.argv, GUIDANCE_SYNC_FLAGS)
  const home = readGuidanceFlag(process.argv, '--home') ?? homedir()
  const canonicalDir =
    readAliasedGuidanceFlag(process.argv, '--config', '--canonical-dir') ??
    join(home, '.config', 'rocket-agents', 'agent-guidance')
  const stateDir =
    readGuidanceFlag(process.argv, '--state-dir') ??
    join(home, '.local', 'state', 'rocket-agents', 'guidance', 'default')
  const rulesInventory = readGuidanceFlag(process.argv, '--rules-inventory')
  const proposalOutput = readGuidanceFlag(process.argv, '--proposal-output')
  const applyProposal = readGuidanceFlag(process.argv, '--apply-proposal')
  const proposalSha256 = readGuidanceFlag(process.argv, '--proposal-sha256')
  const report = await guidanceSync({
    home: resolve(home),
    ...readGuidanceCodexDir(process.argv, process.env),
    canonicalDir: resolve(canonicalDir),
    stateDir: resolve(stateDir),
    dryRun: process.argv.includes('--dry-run'),
    acceptPublished: process.argv.includes('--accept-published'),
    ...(proposalOutput === undefined
      ? {}
      : { proposalOutput: resolve(proposalOutput) }),
    ...(applyProposal === undefined
      ? {}
      : { applyProposal: resolve(applyProposal) }),
    ...(proposalSha256 === undefined ? {} : { proposalSha256 }),
    ...(rulesInventory === undefined
      ? {}
      : { rulesInventoryPath: resolve(rulesInventory) }),
  })
  console.log(JSON.stringify(report, null, 2))
  if (!report.ok) process.exitCode = 1
}
