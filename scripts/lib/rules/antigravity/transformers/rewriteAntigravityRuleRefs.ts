import { toAntigravityRuleFileName } from '../../converters/toAntigravityRuleFileName'

/**
 * Points portable `@rules/cat/name.mdc` references at the file Antigravity has
 * for that rule. `prefix` is the way from the referring file to the rules.
 */
export const rewriteAntigravityRuleRefs = (content: string, prefix: string) =>
  content.replace(
    /@rules\/([\w./-]+\.mdc)/g,
    (_match, rel: string) => `${prefix}${toAntigravityRuleFileName(rel)}`,
  )
