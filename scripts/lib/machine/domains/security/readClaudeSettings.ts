import { readExistingJson } from '../../files/readExistingJson'
import type { ClaudeSettingsPaths } from './types/ClaudeSettingsPaths'

export const readClaudeSettings = async (paths: ClaudeSettingsPaths) => ({
  'claude-personal': await readExistingJson(paths['claude-personal']),
  'claude-secondary': await readExistingJson(paths['claude-secondary']),
})
