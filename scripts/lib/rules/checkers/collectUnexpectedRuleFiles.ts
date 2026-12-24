import { existsSync } from 'node:fs'
import path from 'node:path'
import { listFilesRecursive } from '../../fs/operations/listFilesRecursive'

/** Files in a generated folder that no current rule produces. */
export const collectUnexpectedRuleFiles = async (
  dir: string,
  expected: string[],
) => {
  if (!existsSync(dir)) return []
  const known = new Set(expected.map((file) => path.resolve(file)))
  const files = await listFilesRecursive(dir)
  return files
    .filter((file) => !known.has(path.resolve(file)))
    .map((file) => `Unexpected generated file: ${file}`)
}
