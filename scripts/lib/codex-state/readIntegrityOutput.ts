import type { DatabaseIntegrity } from './types/DatabaseIntegrity'

/**
 * Only sqlite saying that the contents are wrong makes a database corrupt: a
 * repair moves a corrupt one away, and a lock or a failed read is neither.
 */
export const readIntegrityOutput = (
  exitCode: number | null,
  output: string,
): Pick<DatabaseIntegrity, 'status' | 'summary'> => {
  if (exitCode === 0)
    return output.trim() === 'ok'
      ? { status: 'ok', summary: 'integrity check passed' }
      : { status: 'corrupt', summary: 'integrity check failed' }
  if (/is malformed|not a database/u.test(output))
    return { status: 'corrupt', summary: 'integrity check failed' }
  return output.includes('is locked')
    ? { status: 'locked', summary: 'in use by another process, not checked' }
    : { status: 'unreadable', summary: 'sqlite3 could not inspect database' }
}
