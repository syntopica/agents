import { TOML_ESCAPES } from './constants/TOML_ESCAPES'

/** Decodes the body of a double-quoted TOML string. */
export const decodeTomlEscapes = (body: string): string =>
  body.replaceAll(
    /\\(?:u([\da-f]{4})|U([\da-f]{8})|\s*\n\s*|(.))/giu,
    (_match, short?: string, long?: string, sign?: string) => {
      const code = short ?? long
      if (code !== undefined) return String.fromCodePoint(parseInt(code, 16))

      return sign === undefined ? '' : (TOML_ESCAPES[sign] ?? sign)
    },
  )
