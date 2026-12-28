import { dirname, join } from 'node:path'
import { runSqliteIntegrityCheck } from './runSqliteIntegrityCheck'
import type { DatabaseIntegrity } from './types/DatabaseIntegrity'

/**
 * Codex keeps its databases in the home and in `sqlite/`. One in any other
 * folder is a backup or a quarantined copy, which can be corrupt on purpose, so
 * it is named and not checked.
 */
export const inspectCodexDatabase = async (
  codexDir: string,
  name: string,
): Promise<DatabaseIntegrity> => {
  const path = join(codexDir, name)
  return ['.', 'sqlite'].includes(dirname(name))
    ? runSqliteIntegrityCheck(path)
    : {
        path,
        status: 'unchecked',
        summary: 'outside the folders Codex uses, not checked',
      }
}
