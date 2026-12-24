import { CODEX_SKILL_TRIM_MARKERS } from '../constants/CODEX_SKILL_TRIM_MARKERS'

/**
 * Puts `block` into `config`, replacing an existing generated block or
 * appending one when there is none.
 *
 * A pure string transform on purpose: it decides what the file becomes, and the
 * caller decides whether to write it. Everything outside the markers is carried
 * through untouched. The end is the first one after the start: an orphaned end
 * earlier in the file once made every run append a fresh block instead of
 * replacing the fenced one. A start whose own end is gone stops the run: the
 * next end belongs to another block, and what lies between is the user's.
 */
export const applyCodexSkillTrim = (config: string, block: string) => {
  const { start: startMarker, end: endMarker } = CODEX_SKILL_TRIM_MARKERS
  const start = config.indexOf(startMarker)
  if (start === -1) {
    const head = config.trimEnd()
    return head === '' ? `${block}\n` : `${head}\n\n${block}\n`
  }

  const end = config.indexOf(endMarker, start)
  const nextStart = config.indexOf(startMarker, start + startMarker.length)
  if (end === -1 || (nextStart !== -1 && nextStart < end)) {
    throw new Error(
      `the Codex config was left as it is: "${startMarker}" has no "${endMarker}" of its own. Put the end line back after the generated entries, or delete the start line, and run again.`,
    )
  }

  return config.slice(0, start) + block + config.slice(end + endMarker.length)
}
