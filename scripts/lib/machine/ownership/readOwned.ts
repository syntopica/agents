import { readExistingJson } from '../files/readExistingJson'
import type { OwnedRecord } from './OwnedRecord'

/**
 * A missing record is empty. One that cannot be used throws: read as empty, the
 * next write would replace it and disown everything it lists.
 */
export const readOwned = async (path: string): Promise<OwnedRecord> =>
  readExistingJson(path)
