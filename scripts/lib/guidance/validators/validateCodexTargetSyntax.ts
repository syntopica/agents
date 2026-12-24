export const validateCodexTargetSyntax = (document: string): string[] => {
  // Claude does not import from code, and `@scope/name` alone is a package.
  const prose = document.replace(/```[\s\S]*?```|`[^`\n]*`/gu, '')
  if (
    /@(?:[A-Za-z0-9_.-]+\.md|[~./][A-Za-z0-9_./~-]*|[A-Za-z0-9_-]+\/[A-Za-z0-9_./~-]*(?:\.[A-Za-z0-9]|\/))/u.test(
      prose,
    )
  )
    return ['Codex document contains an unresolved Claude import']
  return document.includes('\0') ? ['Codex document contains a NUL byte'] : []
}
