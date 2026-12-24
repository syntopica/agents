import { isOpenTomlStatement } from './isOpenTomlStatement'

/**
 * Splits a TOML file into its lines, with a value written over several lines
 * kept in one piece. A value that is never closed would take the rest of the
 * file with it, so it is refused, as Codex does.
 */
export const toTomlStatements = (contents: string): string[] => {
  const statements: string[] = []
  let open: string | undefined

  for (const line of contents.split('\n')) {
    const statement = open === undefined ? line : `${open}\n${line}`

    if (isOpenTomlStatement(statement)) {
      open = statement
    } else {
      open = undefined
      statements.push(statement)
    }
  }

  if (open !== undefined) {
    throw new Error('the config has a value that is never closed')
  }

  return statements
}
