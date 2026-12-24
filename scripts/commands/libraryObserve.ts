import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { resolveLearningDir } from '../lib/library/cli/resolveLearningDir'
import { resolveLibraryDir } from '../lib/library/cli/resolveLibraryDir'
import { observeTranscripts } from '../lib/library/learning/observeTranscripts'
import { readMachineId } from '../lib/library/learning/readMachineId'
import { readTranscriptIndex } from '../lib/library/learning/readTranscriptIndex'
import { writeInvocationCounts } from '../lib/library/learning/writeInvocationCounts'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { flagValue } from '../lib/machine/cli/flagValue'
import { LIBRARY_OBSERVE_FLAGS } from './constants/LIBRARY_OBSERVE_FLAGS'

export const main = async () => {
  assertKnownFlags(process.argv, LIBRARY_OBSERVE_FLAGS)
  const asJson = process.argv.includes('--json')
  const flag = flagValue(process.argv, '--library')
  const home = homedir()

  const libraryDir = resolveLibraryDir({
    ...(flag === undefined ? {} : { flag }),
    env: process.env,
    home,
  })

  const learningFlag = flagValue(process.argv, '--learning')
  const learningDir = resolveLearningDir({
    ...(learningFlag === undefined ? {} : { flag: learningFlag }),
    env: process.env,
    home,
  })
  const indexPath = join(learningDir, 'transcript-index.json')

  const countsPath = join(learningDir, 'transcript-invocations.json')

  const seen = await readTranscriptIndex<number>(indexPath)
  const counted = await readTranscriptIndex<Record<string, number>>(countsPath)

  const root =
    flagValue(process.argv, '--transcripts') ??
    join(home, '.claude', 'projects')
  const { summary, turns, index, invocationsByFile } = await observeTranscripts(
    root,
    seen,
    counted,
  )

  if (!process.argv.includes('--dry-run')) {
    await fs.mkdir(learningDir, { recursive: true })
    await fs.writeFile(
      join(learningDir, 'requests.jsonl'),
      `${turns.map((turn) => JSON.stringify(turn)).join('\n')}\n`,
    )
    await writeInvocationCounts(
      join(libraryDir, 'learning', 'invocations.json'),
      await readMachineId(learningDir),
      summary.invocations,
    )
    await fs.writeFile(
      countsPath,
      `${JSON.stringify(invocationsByFile, null, 2)}\n`,
    )
    // Last, so a run that fails half way reads the same transcripts again.
    await fs.writeFile(indexPath, `${JSON.stringify(index, null, 2)}\n`)
  }

  console.log(
    asJson
      ? JSON.stringify(summary, null, 2)
      : [
          `transcripts seen: ${String(summary.transcripts)}`,
          `skipped as unchanged: ${String(summary.skipped)}`,
          `human requests observed: ${String(summary.requests)}`,
          `distinct skills and commands invoked: ${String(Object.keys(summary.invocations).length)}`,
        ].join('\n'),
  )
}
