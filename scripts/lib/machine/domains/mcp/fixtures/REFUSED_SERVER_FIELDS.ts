/** Title, the fields added to a valid server, and the one error expected. */
export const REFUSED_SERVER_FIELDS: [
  string,
  Record<string, unknown>,
  RegExp,
][] = [
  ['args as a string', { args: '--mcp' }, /^probe: args must be an array$/u],
  ['env as a list', { env: ['A=b'] }, /^probe: env must be an object$/u],
  ['headers as text', { headers: 'A' }, /^probe: headers must be an object$/u],
  ['disabled as text', { disabled: 'true' }, /disabled must be a boolean/u],
  ['a mistyped key', { enviroment: {} }, /^probe: unknown key enviroment$/u],
  [
    'overrides as a list',
    { target_overrides: [] },
    /target_overrides must be an object/u,
  ],
  [
    'an override for no client',
    { target_overrides: { emacs: {} } },
    /target_overrides\.emacs is not a known target/u,
  ],
  [
    'an override that is no object',
    { target_overrides: { codex: null } },
    /target_overrides\.codex must be an object/u,
  ],
  [
    'a mistyped override key',
    { target_overrides: { codex: { args: [] } } },
    /target_overrides\.codex: unknown key args/u,
  ],
  [
    'appended args as text',
    { target_overrides: { codex: { args_append: '--x' } } },
    /target_overrides\.codex\.args_append must be an array of strings/u,
  ],
  [
    'override env as a list',
    { target_overrides: { codex: { env: [] } } },
    /target_overrides\.codex\.env must be an object/u,
  ],
]
