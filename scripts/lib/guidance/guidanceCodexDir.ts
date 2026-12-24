import { join } from 'node:path'
import type { GuidanceCodexDirOptions } from './types/GuidanceCodexDirOptions'

export const guidanceCodexDir = (options: GuidanceCodexDirOptions): string =>
  options.codexDir ?? join(options.home, '.codex')
