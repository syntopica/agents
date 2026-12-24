import { readFileOrEmpty } from '../../files/readFileOrEmpty'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import { parseTomlServerSections } from './parseTomlServerSections'

export const readCodexServers = async (configPath: string) =>
  parseTomlServerSections(
    await readFileOrEmpty(configPath),
    CODEX_SECTION_PATTERN,
  )
