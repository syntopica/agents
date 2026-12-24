import { join } from 'node:path'
import { writeFileAtomically } from '../../machine/files/writeFileAtomically'
import type { CurationManifest } from '../types/CurationManifest'

export const writeCurationManifest = async (
  libraryDir: string,
  manifest: CurationManifest,
) => {
  await writeFileAtomically(
    join(libraryDir, 'curation.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  )
}
