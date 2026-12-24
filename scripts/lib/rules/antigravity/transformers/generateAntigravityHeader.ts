import type { RuleFrontmatter } from '../../types/RuleFrontmatter'

/**
 * Antigravity discards a rule file without a valid `trigger`.
 * https://antigravity.google/docs/rules
 */
export const generateAntigravityHeader = ({
  alwaysApply,
  globs = '',
  description = 'No description provided.',
}: RuleFrontmatter) => {
  const byFile = globs.trim() === '' ? 'model_decision' : 'glob'
  const trigger = alwaysApply === true ? 'always_on' : byFile
  return [
    '---',
    `trigger: ${trigger}`,
    ...(trigger === 'glob' ? [`globs: ${JSON.stringify(globs)}`] : []),
    `description: ${JSON.stringify(description)}`,
    '---',
    '',
    '',
  ].join('\n')
}
