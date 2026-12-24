import { AGENTS_HEADER_INTRO } from '../constants/AGENTS_HEADER_INTRO'
import { AGENTS_MAX_CHARS } from '../constants/AGENTS_MAX_CHARS'
import { ATOMIC_FILE_RULE_SLIM } from '../constants/ATOMIC_FILE_RULE_SLIM'
import type { RuleItem } from '../types/RuleItem'
import { renderIndexOnly } from './renderIndexOnly'

/**
 * Render bundle as AGENTS.md (index-only: references only, no rule bodies).
 *
 * @param {Array<{ rel: string, frontmatter: object, content: string }>} bundle - From generateBundle
 * @returns {string} - Rendered AGENTS.md content
 */

export function renderAgents(bundle: RuleItem[]) {
  return renderIndexOnly(bundle, {
    format: 'claude',
    title: '# AGENTS.md',
    headerIntro: AGENTS_HEADER_INTRO,
    embedContent: ATOMIC_FILE_RULE_SLIM,
    maxChars: AGENTS_MAX_CHARS,
    includeShortSummary: true,
    referencePrefix: '@rules/',
    onLimit: 'error',
  })
}
