import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { resolveLearningDir } from '../lib/library/cli/resolveLearningDir'
import { aggregateProcedures } from '../lib/library/learning/aggregateProcedures'
import { chunkRequests } from '../lib/library/learning/chunkRequests'
import { parseClassifierOutput } from '../lib/library/learning/parseClassifierOutput'
import { runClassifier } from '../lib/library/learning/runClassifier'
import { writeProcedureAnchors } from '../lib/library/learning/writeProcedureAnchors'
import { amountFlag } from '../lib/machine/cli/amountFlag'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { flagValue } from '../lib/machine/cli/flagValue'
import { CLASSIFY_BATCH_BYTES } from './constants/CLASSIFY_BATCH_BYTES'
import { LIBRARY_CLASSIFY_FLAGS } from './constants/LIBRARY_CLASSIFY_FLAGS'
import type { LibraryClassifyClassified } from './types/LibraryClassifyClassified'
import type { LibraryClassifyParsed } from './types/LibraryClassifyParsed'

export const main = async () => {
  assertKnownFlags(process.argv, LIBRARY_CLASSIFY_FLAGS)
  const home = homedir()
  const command = flagValue(process.argv, '--command')

  if (command === undefined) {
    console.error(
      "usage: library:classify --command '<cmd>' [--batch 160] [--min 2]\n" +
        'the command runs once per batch with LIBRARY_BATCH set to a file holding one request\n' +
        'per line, and must print JSON of the shape { requests: [{ procedure, project }] }',
    )
    process.exitCode = 1
    return
  }

  const perBatch = amountFlag(process.argv, '--batch', 160)
  const minimum = amountFlag(process.argv, '--min', 2)
  const learningFlag = flagValue(process.argv, '--learning')
  const learningDir = resolveLearningDir({
    ...(learningFlag === undefined ? {} : { flag: learningFlag }),
    env: process.env,
    home,
  })

  let lines: string[]
  try {
    lines = (await fs.readFile(join(learningDir, 'requests.jsonl'), 'utf8'))
      .split('\n')
      .filter((line) => line.trim() !== '')
  } catch {
    console.error(
      `no requests.jsonl under ${learningDir}; run library:observe first`,
    )
    process.exitCode = 1
    return
  }

  const requests: string[] = []
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as LibraryClassifyParsed
      if (typeof parsed.text === 'string' && parsed.text.trim() !== '') {
        requests.push(parsed.text.replaceAll('\n', ' '))
      }
    } catch {
      continue
    }
  }

  const batches = chunkRequests(requests, perBatch, CLASSIFY_BATCH_BYTES)
  const batchDir = join(learningDir, 'batches')
  await fs.mkdir(batchDir, { recursive: true })

  const anchorsPath = await writeProcedureAnchors(learningDir)

  const classified: LibraryClassifyClassified[] = []
  let failed = 0

  for (const [index, batch] of batches.entries()) {
    const batchPath = join(batchDir, `batch-${String(index + 1)}.txt`)
    await fs.writeFile(batchPath, `${batch.join('\n')}\n`)

    const parsed = parseClassifierOutput(
      await runClassifier(command, batchPath, anchorsPath),
    )

    if (parsed.length === 0) {
      failed++
      console.error(`batch ${String(index + 1)} returned nothing usable`)
      continue
    }

    classified.push(...parsed)
  }

  if (classified.length === 0) {
    console.error('nothing was classified; procedures.json was left as it is')
    process.exitCode = 1
    return
  }

  const procedures = aggregateProcedures(classified, minimum)
  await fs.writeFile(
    join(learningDir, 'procedures.json'),
    `${JSON.stringify(procedures, null, 1)}\n`,
  )

  console.log(
    [
      `requests classified: ${String(classified.length)} of ${String(requests.length)}`,
      `batches that returned nothing: ${String(failed)} of ${String(batches.length)}`,
      `procedures written: ${String(procedures.length)}`,
    ].join('\n'),
  )

  if (failed > 0) {
    process.exitCode = 1
  }
}
