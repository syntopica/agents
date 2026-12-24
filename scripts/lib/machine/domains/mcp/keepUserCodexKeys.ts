import { codexServerEndpoint } from './codexServerEndpoint'
import { CODEX_ENDPOINT_KEYS } from './constants/CODEX_ENDPOINT_KEYS'
import { CODEX_RENDERED_KEYS } from './constants/CODEX_RENDERED_KEYS'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import { parseTomlServerSections } from './parseTomlServerSections'
import { readCodexServerKeys } from './readCodexServerKeys'
import { toTomlStatements } from './toTomlStatements'
import type { KeepUserCodexKeysInput } from './types/KeepUserCodexKeysInput'

/**
 * Adds to each rendered server the keys its table has now and the manifest
 * cannot express, such as `enabled_tools`: only the user can have set them.
 */
export const keepUserCodexKeys = ({
  contents,
  toml,
}: KeepUserCodexKeysInput) => {
  const userKeys = readCodexServerKeys(contents)
  const live = parseTomlServerSections(contents, CODEX_SECTION_PATTERN)
  const rendered = parseTomlServerSections(toml, CODEX_SECTION_PATTERN)

  return toTomlStatements(toml)
    .flatMap((statement) => {
      const [, name = '', table] = CODEX_SECTION_PATTERN.exec(statement) ?? []
      const keys = table === undefined ? (userKeys.get(name) ?? []) : []
      const endpoint = codexServerEndpoint(rendered[name])
      const sameEndpoint =
        endpoint !== undefined && endpoint === codexServerEndpoint(live[name])

      return [
        statement,
        ...keys
          .filter(
            ({ key }) =>
              !CODEX_RENDERED_KEYS.includes(key) &&
              (sameEndpoint || !CODEX_ENDPOINT_KEYS.includes(key)),
          )
          .map(({ text }) => text),
      ]
    })
    .join('\n')
}
