/**
 * Keeps text unchanged through systemd, which reads backslashes, percent signs
 * and dollar signs even inside a single-quoted argument.
 */
export const escapeSystemdArgument = (value: string): string =>
  value
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\n', '\\n')
    .replaceAll('%', '%%')
    .replaceAll('$', () => '$$')
