/**
 * Every string, comment and bare word of a TOML value. `open` is a multi-line
 * string that the text so far does not close, so it comes after the closed ones.
 */
export const TOML_TOKEN_PATTERN = new RegExp(
  [
    /"""(?:\\[\s\S]|[^\\])*?"""/u,
    /'''[\s\S]*?'''/u,
    /(?<open>(?:"""|''')[\s\S]*)/u,
    /"(?:\\.|[^"\\\n])*"/u,
    /'[^'\n]*'/u,
    /#[^\n]*/u,
    /[^\s,[\]{}"'#=]+/u,
  ]
    .map(({ source }) => source)
    .join('|'),
  'gu',
)
