import { isRecord } from '../../guidance/isRecord'
import { readExistingJson } from '../../machine/files/readExistingJson'
import { mergeInvocationCounts } from './mergeInvocationCounts'

/**
 * Sums the counts of every machine. A count beside them, with no machine, is
 * from before they were kept apart. An unreadable file throws: read as empty,
 * it would make every skill look unused.
 */
export const readInvocationCounts = async (
  path: string,
): Promise<Record<string, number>> => {
  const stored = await readExistingJson(path)
  const perMachine = Object.values(stored).filter((value) => isRecord(value))

  return mergeInvocationCounts(
    [stored, ...perMachine].map((counts) =>
      Object.fromEntries(
        Object.entries(counts).filter(
          (entry): entry is [string, number] => typeof entry[1] === 'number',
        ),
      ),
    ),
  )
}
