import path from 'node:path'
import { readPathOverride } from '../operations/readPathOverride'
import { HOME } from './HOME'

export const CODEX_HOME =
  readPathOverride(process.env, 'CODEX_HOME') ?? path.join(HOME, '.codex')
