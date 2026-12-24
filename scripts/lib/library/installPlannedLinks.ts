import { installCopiedSkill } from './installCopiedSkill'
import { installLink } from './installLink'
import { linkStrategyForTarget } from './linkStrategyForTarget'
import type { InstallPlannedLinksInput } from './types/InstallPlannedLinksInput'
import type { InstallPlannedLinksResult } from './types/InstallPlannedLinksResult'

export const installPlannedLinks = async ({
  links,
  linkDir,
  libraryDir,
  target,
  dryRun,
}: InstallPlannedLinksInput): Promise<InstallPlannedLinksResult> => {
  const created: string[] = []
  const foreign: string[] = []
  const strategy = linkStrategyForTarget(target)

  for (const link of links) {
    const outcome =
      strategy === 'copy'
        ? await installCopiedSkill(link, linkDir, target, dryRun)
        : await installLink(link, linkDir, libraryDir, dryRun)

    if (outcome.kind === 'created') created.push(link.name)
    if (outcome.kind === 'foreign') foreign.push(outcome.message)
  }

  return { created, foreign }
}
