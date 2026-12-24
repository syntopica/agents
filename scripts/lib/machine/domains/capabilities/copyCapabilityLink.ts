import { join } from 'node:path'
import { readExistingJson } from '../../files/readExistingJson'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { backUpEditedCopy } from './backUpEditedCopy'
import { digestPath } from './digestPath'
import { replaceCapabilityCopy } from './replaceCapabilityCopy'
import type { CapabilityTarget } from './types/CapabilityTarget'

/**
 * Brings one copied target up to date. `copied.json` holds what the last run
 * left at each path, so anything else found there is an edit and is kept.
 */
export const copyCapabilityLink = async (
  link: CapabilityTarget['links'][number],
  changed: boolean,
  stateDir: string,
) => {
  const digestsPath = join(stateDir, 'copied.json')
  const digests = await readExistingJson(digestsPath)
  if (changed) {
    const found = await digestPath(link.target)
    if (found !== undefined && found !== digests[link.target])
      await backUpEditedCopy(link.target, stateDir)
    await replaceCapabilityCopy(link)
  }

  const digest = await digestPath(link.target)
  if (digest === digests[link.target]) return
  digests[link.target] = digest
  await writeFileAtomically(
    digestsPath,
    `${JSON.stringify(digests, null, 2)}\n`,
  )
}
