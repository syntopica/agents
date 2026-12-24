import { promises as fs } from 'node:fs'
import { countInvokedSkills } from './countInvokedSkills'
import { listTranscriptFiles } from './listTranscriptFiles'
import { mergeInvocationCounts } from './mergeInvocationCounts'
import { readTranscriptTurns } from './readTranscriptTurns'
import type { ObservationResult } from './types/ObservationResult'
import type { ObservedTurn } from './types/ObservedTurn'

export const observeTranscripts = async (
  root: string,
  seen: Record<string, number>,
  counted: Record<string, Record<string, number>> = {},
): Promise<ObservationResult> => {
  const files = await listTranscriptFiles(root)
  const transcripts: ObservedTurn[][] = []
  const index: Record<string, number> = { ...seen }
  const invocationsByFile = { ...counted }
  let skipped = 0

  for (const file of files) {
    let contents: string
    let modified: number
    try {
      modified = (await fs.stat(file)).mtimeMs

      if (seen[file] === modified && counted[file] !== undefined) {
        skipped++
        continue
      }

      contents = await fs.readFile(file, 'utf8')
    } catch {
      continue
    }

    const observed = readTranscriptTurns(contents)
    invocationsByFile[file] = countInvokedSkills(observed)

    // Seen before counts were kept per transcript: its requests were already
    // handed over, only its invocations were missing.
    if (seen[file] !== modified) {
      transcripts.push(observed)
    }

    index[file] = modified
  }

  const turns = transcripts
    .flat()
    .filter((turn) => turn.invokedSkill === undefined)

  return {
    summary: {
      transcripts: files.length,
      skipped,
      requests: turns.length,
      invocations: mergeInvocationCounts(
        files.map((file) => invocationsByFile[file] ?? {}),
      ),
    },
    turns,
    transcripts,
    index,
    invocationsByFile,
  }
}
