import { join } from 'node:path'
import { HOME } from '../../../link/constants/HOME'
import { cleanGlobalPrefix } from '../../../link/operations/cleanGlobalPrefix'
import { linkOneWithBackup } from '../../../link/operations/linkOneWithBackup'
import { pathExists } from '../../../link/operations/pathExists'
import { copyCapabilityLink } from './copyCapabilityLink'
import { isCapabilityTargetDetected } from './isCapabilityTargetDetected'
import { planCapabilityLinks } from './planCapabilityLinks'
import { removeCopies } from './removeCopies'
import { removeRetiredCopies } from './removeRetiredCopies'
import type { CapabilityTarget } from './types/CapabilityTarget'

export const applyCapabilityLinks = async (
  target: CapabilityTarget,
  stateDir = join(HOME, '.agents-machine'),
) => {
  if (target.support === 'unsupported') {
    return {
      status: 'unsupported' as const,
      linked: 0,
      copied: 0,
      cleaned: [] as string[],
    }
  }
  if (!(await isCapabilityTargetDetected(target))) {
    return {
      status: 'unavailable' as const,
      linked: 0,
      copied: 0,
      cleaned: [] as string[],
    }
  }

  const cleaned: string[] = []
  for (const cleanup of target.cleanup ?? []) {
    cleaned.push(...(await cleanGlobalPrefix(cleanup.dir, cleanup.prefix)))
  }
  if (target.copiesDir !== undefined) {
    cleaned.push(
      ...(await removeRetiredCopies(
        target.copiesDir,
        target.links.map((link) => link.target),
        stateDir,
      )),
    )
  }
  cleaned.push(...(await removeCopies(target.retiredPaths ?? [], stateDir)))
  const planned = await planCapabilityLinks(target)
  const changedTargets = new Set(planned.map((change) => change.target))
  let linked = 0
  let copied = 0

  for (const link of target.links) {
    const changed = changedTargets.has(link.target)
    if (link.method === 'copy' && (await pathExists(link.source))) {
      await copyCapabilityLink(link, changed, stateDir)
      if (changed) copied++
    }
    if (link.method === 'symlink' && changed) {
      await linkOneWithBackup(link)
      linked++
    }
  }

  return { status: 'supported' as const, linked, copied, cleaned }
}
