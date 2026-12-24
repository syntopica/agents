import { resolve } from 'node:path'
import { readPathOverride } from '../../link/operations/readPathOverride'
import type { GuidanceCodexDirOptions } from '../types/GuidanceCodexDirOptions'
import { readGuidanceFlag } from './readGuidanceFlag'

/** CODEX_HOME describes this session's home, so an explicit --home wins over it. */
export const readGuidanceCodexDir = (
  argv: string[],
  env: NodeJS.ProcessEnv,
): Pick<GuidanceCodexDirOptions, 'codexDir'> => {
  if (readGuidanceFlag(argv, '--home') !== undefined) return {}
  const codexDir = readPathOverride(env, 'CODEX_HOME')
  return codexDir === undefined ? {} : { codexDir: resolve(codexDir) }
}
