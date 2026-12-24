import { readExistingJson } from '../../files/readExistingJson'
import { toServerRecord } from './toServerRecord'

export const readClaudeServers = async (configPath: string) =>
  toServerRecord((await readExistingJson(configPath))['mcpServers'])
