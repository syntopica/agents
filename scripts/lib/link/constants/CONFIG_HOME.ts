import path from 'node:path'
import { readPathOverride } from '../operations/readPathOverride'
import { HOME } from './HOME'

export const CONFIG_HOME =
  readPathOverride(process.env, 'XDG_CONFIG_HOME') ?? path.join(HOME, '.config')
