import { decodeTomlEscapes } from './decodeTomlEscapes'

/** The text of one TOML string token; a bare word is returned as it is. */
export const unquoteTomlString = (token: string): string => {
  const quote = /^(?:"""|'''|"|')/u.exec(token)?.[0]
  if (quote === undefined) return token

  const quoted = token.slice(quote.length, -quote.length)
  // The first line break of a multi-line string is not part of it.
  const body = quote.length === 3 ? quoted.replace(/^\r?\n/u, '') : quoted

  return quote.startsWith('"') ? decodeTomlEscapes(body) : body
}
