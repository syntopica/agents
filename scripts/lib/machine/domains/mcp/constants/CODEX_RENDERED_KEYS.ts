import { CODEX_RENDERED_TABLES } from './CODEX_RENDERED_TABLES'

/** The keys of a server's own table that belong to the manifest. */
export const CODEX_RENDERED_KEYS = [
  ...CODEX_RENDERED_TABLES,
  'command',
  'args',
  'url',
  'startup_timeout_sec',
  // The same setting under its other name.
  'startup_timeout_ms',
  'required',
  'default_tools_approval_mode',
]
