import { toAntigravityRuleFileName } from '../converters/toAntigravityRuleFileName'
import type { RuleItem } from '../types/RuleItem'

/** Relative to ~/.gemini, where the index that lists the rules is installed. */
export const getAntigravityReference = (item: RuleItem) =>
  `@config/rules/${toAntigravityRuleFileName(item.rel)}`
