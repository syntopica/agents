import { join } from 'node:path'
import { readPathOverride } from '../link/operations/readPathOverride'

/** The folder Codex itself uses: CODEX_HOME when it is set, else ~/.codex. */
export const resolveCodexHome = (env: NodeJS.ProcessEnv, home: string) =>
  readPathOverride(env, 'CODEX_HOME') ?? join(home, '.codex')
