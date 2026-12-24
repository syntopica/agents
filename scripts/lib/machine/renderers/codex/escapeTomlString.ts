/**
 * A TOML basic string. JSON escapes the same signs in the same way, except for
 * DEL, which TOML does not allow as it is.
 */
export const escapeTomlString = (value: string) =>
  JSON.stringify(value).replaceAll('\u007F', String.raw`\u007F`)
