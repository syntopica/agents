import { isRecord } from '../../guidance/isRecord'
import { readExistingJson } from '../../machine/files/readExistingJson'
import { writeFileAtomically } from '../../machine/files/writeFileAtomically'

/**
 * Replaces the counts of one machine and keeps the others, because the library
 * syncs between machines and each one sees only its own sessions.
 */
export const writeInvocationCounts = async (
  path: string,
  machineId: string,
  counts: Record<string, number>,
) => {
  // shortcut: a retired machine keeps counting, delete its key by hand when a
  // skill only it used should be parked.
  const machines = Object.entries(await readExistingJson(path)).filter(
    ([, value]) => isRecord(value),
  )

  await writeFileAtomically(
    path,
    `${JSON.stringify({ ...Object.fromEntries(machines), [machineId]: counts }, null, 2)}\n`,
  )
}
