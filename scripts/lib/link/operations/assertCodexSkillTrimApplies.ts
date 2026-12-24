import { promises as fs } from 'node:fs'
import path from 'node:path'
import { CODEX_HOME } from '../constants/CODEX_HOME'
import { applyCodexSkillTrim } from './applyCodexSkillTrim'

/** Throws what the trim would throw, while nothing has been linked yet. */
export const assertCodexSkillTrimApplies = async (
  configPath = path.join(CODEX_HOME, 'config.toml'),
): Promise<void> => {
  const config = await fs
    .readFile(configPath, 'utf8')
    .catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return ''
      throw error
    })
  applyCodexSkillTrim(config, '')
}
