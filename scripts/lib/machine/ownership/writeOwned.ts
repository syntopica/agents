import { writeFileAtomically } from '../files/writeFileAtomically'
import type { OwnedRecord } from './OwnedRecord'

export const writeOwned = async (path: string, record: OwnedRecord) => {
  await writeFileAtomically(path, `${JSON.stringify(record, null, 2)}\n`)
}
