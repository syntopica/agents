import { ANTIGRAVITY_MAX_BYTES } from '../antigravity/constants/ANTIGRAVITY_MAX_BYTES'
import { generateAntigravityHeader } from '../antigravity/transformers/generateAntigravityHeader'
import { rewriteAntigravityRuleRefs } from '../antigravity/transformers/rewriteAntigravityRuleRefs'
import type { RuleItem } from '../types/RuleItem'

/** One rule as Antigravity loads it; references point at sibling files. */
export const toAntigravityRule = ({
  rel,
  frontmatter,
  content = '',
}: RuleItem) => {
  const rule =
    generateAntigravityHeader(frontmatter ?? {}) +
    rewriteAntigravityRuleRefs(content, '@')
  const size = Buffer.byteLength(rule)
  if (size > ANTIGRAVITY_MAX_BYTES)
    throw new Error(
      `${rel}: ${String(size)} bytes, and Antigravity cuts a rule at ${String(ANTIGRAVITY_MAX_BYTES)}. Split the rule.`,
    )
  return rule
}
