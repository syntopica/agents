import { mergeInvocationCounts } from './mergeInvocationCounts'
import { readCodexSkillReads } from './readCodexSkillReads'
import { readRolloutBytes } from './readRolloutBytes'
import { toCodexInvocationText } from './toCodexInvocationText'

/**
 * Counts skill reads in one rollout, looking only at the lines where the agent
 * invoked a tool. Scanning the whole file instead counts the injected skill
 * catalogue and command output, which is what made these numbers meaningless.
 * Undefined means the file could not be read, which is not the same as no use.
 */
export const readCodexSkillReadsFromFile = async (path: string) => {
  let contents: Buffer

  try {
    contents = await readRolloutBytes(path)
  } catch {
    return undefined
  }

  const perLine: Record<string, number>[] = []

  // Line by line from the bytes: a long session does not fit in one string.
  for (let start = 0; start < contents.length;) {
    const newline = contents.indexOf(10, start)
    const end = newline === -1 ? contents.length : newline
    const invocation = toCodexInvocationText(
      contents.toString('utf8', start, end),
    )

    if (invocation !== undefined) {
      perLine.push(readCodexSkillReads(invocation))
    }

    start = end + 1
  }

  return mergeInvocationCounts(perLine)
}
