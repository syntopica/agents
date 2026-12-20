/**
 * Build the stdin of a PreToolUse hook for one Bash call whose command holds
 * quotes, a shell expansion and non-ASCII text, so a test can tell whether the
 * input reached rtk byte for byte.
 *
 * @param {Record<string, unknown>} fields - Top-level hook fields, such as permission_mode.
 * @returns {string} - The hook input as JSON.
 */
export const rtkBashCall = (fields: Record<string, unknown>): string =>
  JSON.stringify({
    ...fields,
    tool_name: 'Bash',
    tool_input: { command: `cat 'README.md' "$HOME" ñ` },
  })
