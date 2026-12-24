import { TOML_TOKEN_PATTERN } from './constants/TOML_TOKEN_PATTERN'

/** The strings, still quoted, and bare words of a value, without comments. */
export const toTomlTokens = (raw: string): string[] =>
  [...raw.matchAll(TOML_TOKEN_PATTERN)]
    .map(([token]) => token)
    .filter((token) => !token.startsWith('#'))
