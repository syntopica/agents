/** The markup Claude Code writes, at the start of a turn, for a typed command. */
export const TYPED_COMMAND_PATTERN =
  /^(?:<command-message>[^<]*<\/command-message>\s*)?<command-name>\/?([^<\s]+)<\/command-name>/
