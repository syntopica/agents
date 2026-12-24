import { toTomlTokens } from './toTomlTokens'
import { unquoteTomlString } from './unquoteTomlString'

/** The string values of a table written on one line, `{ KEY = "value" }`. */
export const parseTomlInlineTable = (raw: string): Record<string, string> => {
  const tokens = toTomlTokens(raw).map((token) => unquoteTomlString(token))

  return Object.fromEntries(
    tokens.flatMap((token, index) =>
      index % 2 === 0 ? [[token, tokens[index + 1] ?? '']] : [],
    ),
  )
}
