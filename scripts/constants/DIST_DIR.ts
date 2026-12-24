import path from 'node:path'
import { ROOT } from './ROOT'

/** Where the compile steps write; `pnpm run build` points it at a staging directory. */
export const DIST_DIR =
  process.env['AGENTS_DIST_DIR'] ?? path.join(ROOT, 'dist')
