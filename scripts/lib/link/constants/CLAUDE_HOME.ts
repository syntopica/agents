import path from 'node:path'
import { readPathOverride } from '../operations/readPathOverride'
import { HOME } from './HOME'

export const CLAUDE_HOME =
  readPathOverride(process.env, 'CLAUDE_CONFIG_DIR') ??
  path.join(HOME, '.claude')
