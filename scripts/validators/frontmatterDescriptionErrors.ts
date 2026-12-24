import { isScalar, parseDocument } from 'yaml'

/**
 * Reports a description that a YAML parser would not read as it is written. A
 * skill whose frontmatter does not parse can never be selected by its
 * description, with no warning anywhere; a ` #` cuts the text off just as
 * quietly.
 */
export const frontmatterDescriptionErrors = (frontmatter: string): string[] => {
  const document = parseDocument(frontmatter)
  const [error] = document.errors
  if (error !== undefined)
    return [`frontmatter is not valid YAML: ${error.message}`]

  if (!document.has('description'))
    return ['frontmatter has no description field']
  const description = document.get('description', true)
  if (!isScalar(description) || typeof description.value !== 'string')
    return ['description is not text']
  if (description.value.trim() === '') return ['description is empty']
  if (typeof description.comment === 'string')
    return [`YAML drops the text after " #": "#${description.comment}"`]
  return []
}
