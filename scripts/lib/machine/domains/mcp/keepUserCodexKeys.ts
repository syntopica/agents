import { CODEX_RENDERED_KEYS } from './constants/CODEX_RENDERED_KEYS'
import { CODEX_SECTION_PATTERN } from './constants/CODEX_SECTION_PATTERN'
import { CODEX_TRANSPORT_KEYS } from './constants/CODEX_TRANSPORT_KEYS'
import { readCodexServerKeys } from './readCodexServerKeys'
import { toTomlStatements } from './toTomlStatements'
import type { CodexServerKey } from './types/CodexServerKey'
import type { KeepUserCodexKeysInput } from './types/KeepUserCodexKeysInput'

/**
 * Adds to each rendered server the keys its table has now and the manifest
 * cannot express, such as `enabled_tools`: only the user can have set them.
 */
export const keepUserCodexKeys = ({
  contents,
  toml,
}: KeepUserCodexKeysInput) => {
  const live = readCodexServerKeys(contents)
  const rendered = readCodexServerKeys(toml)
  const isRemote = (keys: CodexServerKey[] = []) =>
    keys.some(({ key }) => key === 'url')

  return toTomlStatements(toml)
    .flatMap((statement) => {
      const [, name = '', table] = CODEX_SECTION_PATTERN.exec(statement) ?? []
      const keys = table === undefined ? (live.get(name) ?? []) : []
      const sameTransport = isRemote(keys) === isRemote(rendered.get(name))

      return [
        statement,
        ...keys
          .filter(
            ({ key }) =>
              !CODEX_RENDERED_KEYS.includes(key) &&
              (sameTransport || !CODEX_TRANSPORT_KEYS.includes(key)),
          )
          .map(({ text }) => text),
      ]
    })
    .join('\n')
}
