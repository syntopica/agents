export interface GuidanceSyncOptions {
  home: string
  codexDir?: string
  canonicalDir: string
  stateDir: string
  dryRun?: boolean
  acceptPublished?: boolean
  rulesInventoryPath?: string
  proposalOutput?: string
  applyProposal?: string
  proposalSha256?: string
}
