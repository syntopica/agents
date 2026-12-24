import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { readFileOrEmpty } from '../../machine/files/readFileOrEmpty'
import { writeFileAtomically } from '../../machine/files/writeFileAtomically'

/** A random name for this machine, so the synced counts carry no host name. */
export const readMachineId = async (learningDir: string) => {
  const path = join(learningDir, 'machine-id')
  const known = (await readFileOrEmpty(path)).trim()

  if (known !== '') {
    return known
  }

  const created = randomUUID()
  await writeFileAtomically(path, `${created}\n`)
  return created
}
