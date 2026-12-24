import { TOML_KEY_VALUE_PATTERN } from './constants/TOML_KEY_VALUE_PATTERN'
import { toTomlStatements } from './toTomlStatements'

export const parseTomlServerSections = (
  contents: string,
  sectionPattern: RegExp,
) => {
  const servers: Record<string, Record<string, string>> = {}
  let current: string | undefined
  let currentSubTable: string | undefined

  for (const statement of toTomlStatements(contents)) {
    const trimmed = statement.trim()

    if (trimmed.startsWith('[')) {
      const match = sectionPattern.exec(trimmed)
      current = match?.[1]
      currentSubTable = match?.[2]

      if (current !== undefined && servers[current] === undefined) {
        servers[current] = {}
      }
      continue
    }

    if (current === undefined) {
      continue
    }

    const keyValue = TOML_KEY_VALUE_PATTERN.exec(trimmed)
    const target = servers[current]

    if (
      keyValue?.[1] !== undefined &&
      keyValue[2] !== undefined &&
      target !== undefined
    ) {
      const name = keyValue[1].replaceAll('"', '')
      const key =
        currentSubTable === undefined ? name : `${currentSubTable}.${name}`
      target[key] = keyValue[2].trim()
    }
  }

  return servers
}
