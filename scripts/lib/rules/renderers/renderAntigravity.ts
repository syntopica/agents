import { ATOMIC_FILE_RULE_SLIM } from '../constants/ATOMIC_FILE_RULE_SLIM'
import { GEMINI_HEADER_INTRO } from '../constants/GEMINI_HEADER_INTRO'
import { GEMINI_MAX_CHARS } from '../constants/GEMINI_MAX_CHARS'
import { getActivation } from '../resolvers/getActivation'
import { getAntigravityReference } from '../resolvers/getAntigravityReference'
import type { RuleItem } from '../types/RuleItem'
import { renderIndexOnly } from './renderIndexOnly'

/**
 * Render bundle as GEMINI.md (index-only with optional activation badges).
 *
 * @param {Array<{ rel: string, frontmatter: object, content: string }>} bundle - From generateBundle
 * @returns {string} - Rendered GEMINI.md content
 */

export function renderAntigravity(bundle: RuleItem[]) {
  return renderIndexOnly(bundle, {
    format: 'claude',
    title: '# GEMINI.md',
    headerIntro: GEMINI_HEADER_INTRO,
    embedContent: ATOMIC_FILE_RULE_SLIM,
    maxChars: GEMINI_MAX_CHARS,
    includeShortSummary: true,
    getRuleRef: getAntigravityReference,
    onLimit: 'error',

    getRuleBadges: (item) => [getActivation(item)],
  }).replace(/(?<!\w)@(?!config\/rules\/)/g, '')
}
