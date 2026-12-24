import { codexServerEndpoint } from './codexServerEndpoint'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import { parseTomlServerSections } from './parseTomlServerSections'
import type { KeepUserCodexKeysInput } from './types/KeepUserCodexKeysInput'

/** The rendered servers that the config now reaches somewhere else. */
export const listMovedCodexServers = ({
  contents,
  toml,
}: Omit<KeepUserCodexKeysInput, 'moved'>): Set<string> => {
  const live = parseTomlServerSections(contents, CODEX_SECTION_PATTERN)

  return new Set(
    Object.entries(parseTomlServerSections(toml, CODEX_SECTION_PATTERN))
      .filter(([name, server]) => {
        const endpoint = codexServerEndpoint(server)
        return (
          endpoint === undefined || endpoint !== codexServerEndpoint(live[name])
        )
      })
      .map(([name]) => name),
  )
}
