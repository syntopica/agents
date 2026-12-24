import { homedir } from 'node:os'
import { join } from 'node:path'
import { resolveCodexHome } from '../lib/codex-state/resolveCodexHome'
import { resolveLearningDir } from '../lib/library/cli/resolveLearningDir'
import { resolveLibraryDir } from '../lib/library/cli/resolveLibraryDir'
import { listCodexRollouts } from '../lib/library/learning/listCodexRollouts'
import { looksLikeListingArtifact } from '../lib/library/learning/looksLikeListingArtifact'
import { mergeInvocationCounts } from '../lib/library/learning/mergeInvocationCounts'
import { readCodexSkillReadsFromFile } from '../lib/library/learning/readCodexSkillReadsFromFile'
import { readMachineId } from '../lib/library/learning/readMachineId'
import { writeInvocationCounts } from '../lib/library/learning/writeInvocationCounts'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { flagValue } from '../lib/machine/cli/flagValue'
import { flagValues } from '../lib/machine/cli/flagValues'
import { LIBRARY_OBSERVE_CODEX_FLAGS } from './constants/LIBRARY_OBSERVE_CODEX_FLAGS'

export const main = async () => {
  assertKnownFlags(process.argv, LIBRARY_OBSERVE_CODEX_FLAGS)
  const home = homedir()
  const asJson = process.argv.includes('--json')
  const libraryFlag = flagValue(process.argv, '--library')

  const libraryDir = resolveLibraryDir({
    ...(libraryFlag === undefined ? {} : { flag: libraryFlag }),
    env: process.env,
    home,
  })

  const sessionRoots = flagValues(process.argv, '--sessions')
  const roots =
    sessionRoots.length === 0
      ? [join(resolveCodexHome(process.env, home), 'sessions')]
      : sessionRoots
  const files = [
    ...new Set(
      (await Promise.all(roots.map((root) => listCodexRollouts(root)))).flat(),
    ),
  ]
  const perFile: Record<string, number>[] = []
  let unread = 0

  for (const file of files) {
    const reads = await readCodexSkillReadsFromFile(file)
    if (reads === undefined) {
      unread++
    } else {
      perFile.push(reads)
    }
  }

  const counts = mergeInvocationCounts(perFile)

  const distinct = Object.keys(counts).length
  const artifact = looksLikeListingArtifact(counts)

  if (artifact) {
    console.error(
      'these counts are catalogue listings, not reads: too many skills share the same total.\n' +
        'Codex-side usage stays unmeasured rather than being reported as if it were real.',
    )
    process.exitCode = 1
    return
  }

  if (!process.argv.includes('--dry-run')) {
    const learningFlag = flagValue(process.argv, '--learning')
    const learningDir = resolveLearningDir({
      ...(learningFlag === undefined ? {} : { flag: learningFlag }),
      env: process.env,
      home,
    })
    await writeInvocationCounts(
      join(libraryDir, 'learning', 'codex-reads.json'),
      await readMachineId(learningDir),
      counts,
    )
  }

  const ranked = Object.entries(counts).toSorted(
    (left, right) => right[1] - left[1],
  )

  console.log(
    asJson
      ? JSON.stringify(
          { rollouts: files.length, unread, distinct, counts },
          null,
          2,
        )
      : [
          `rollouts scanned: ${String(files.length)}`,
          `rollouts that could not be read: ${String(unread)}`,
          `skills read at least once: ${String(distinct)}`,
          ...ranked
            .slice(0, 15)
            .map(
              ([skill, count]) => `  ${String(count).padStart(4)}  ${skill}`,
            ),
        ].join('\n'),
  )
}
