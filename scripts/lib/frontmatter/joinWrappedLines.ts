/**
 * The top-level fields of a frontmatter block, one line each. An indented line
 * continues the field above it, as in a folded (`>-`) or wrapped YAML value.
 */
export const joinWrappedLines = (frontmatter: string): string[] => {
  const fields: string[] = []
  for (const line of frontmatter.split(/\r?\n/)) {
    if (line.trim() === '') continue
    const field = /^\s/.test(line) ? fields.pop() : undefined
    if (field === undefined) fields.push(line)
    else fields.push(`${field.replace(/:\s*[|>][+-]?$/, ':')} ${line.trim()}`)
  }
  return fields
}
