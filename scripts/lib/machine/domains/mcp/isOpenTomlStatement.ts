import { TOML_TOKEN_PATTERN } from './constants/TOML_TOKEN_PATTERN'

/** Whether an array, a table or a string goes on in the next line. */
export const isOpenTomlStatement = (text: string): boolean => {
  for (const { groups } of text.matchAll(TOML_TOKEN_PATTERN)) {
    if (groups?.['open'] !== undefined) return true
  }

  let depth = 0
  for (const sign of text.replaceAll(TOML_TOKEN_PATTERN, '')) {
    if ('[{'.includes(sign)) depth += 1
    if (']}'.includes(sign)) depth -= 1
  }
  return depth > 0
}
