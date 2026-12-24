import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathExists } from '../lib/codex-state/pathExists'
import { planLoopStages } from '../lib/library/cli/planLoopStages'
import { readLoopConfig } from '../lib/library/cli/readLoopConfig'
import { resolveLearningDir } from '../lib/library/cli/resolveLearningDir'
import { runLoopStage } from '../lib/library/cli/runLoopStage'
import type { StageResult } from '../lib/library/cli/types/StageResult'
import { MAX_LOOP_ATTEMPTS } from '../lib/library/learning/constants/MAX_LOOP_ATTEMPTS'
import { isLoopDue } from '../lib/library/learning/isLoopDue'
import { isRetryDue } from '../lib/library/learning/isRetryDue'
import { readLoopState } from '../lib/library/learning/readLoopState'
import { selectRetryStages } from '../lib/library/learning/selectors/selectRetryStages'
import type { LoopState } from '../lib/library/learning/types/LoopState'
import { writeLoopReport } from '../lib/library/learning/writeLoopReport'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { flagValue } from '../lib/machine/cli/flagValue'
import { writeFileAtomically } from '../lib/machine/files/writeFileAtomically'
import { LIBRARY_LOOP_FLAGS } from './constants/LIBRARY_LOOP_FLAGS'

export const main = async () => {
  assertKnownFlags(process.argv, LIBRARY_LOOP_FLAGS)
  const home = homedir()
  const dryRun = process.argv.includes('--dry-run')
  const learningFlag = flagValue(process.argv, '--learning')

  const learningDir = resolveLearningDir({
    ...(learningFlag === undefined ? {} : { flag: learningFlag }),
    env: process.env,
    home,
  })

  const reportsDir = join(learningDir, 'reports')
  const statePath = join(learningDir, 'loop-state.json')
  const date = new Date().toISOString().slice(0, 10)
  const state = await readLoopState(statePath)
  let retried: LoopState | undefined
  const ifDue = flagValue(process.argv, '--if-due')

  if (ifDue !== undefined) {
    const intervalDays = Number(ifDue)

    if (!Number.isFinite(intervalDays) || intervalDays <= 0) {
      console.error(`--if-due expects a positive number of days, got: ${ifDue}`)
      process.exitCode = 1
      return
    }

    const reportNames = await fs.readdir(reportsDir).catch(() => [] as string[])

    if (!isLoopDue(reportNames, intervalDays, new Date())) {
      if (!isRetryDue(state, date)) {
        console.log(
          `skipped: a report younger than ${String(intervalDays)} day(s) exists in ${reportsDir}`,
        )
        return
      }
      retried = state
    }
  }

  const config = await readLoopConfig(learningDir)
  const classifyCommand =
    flagValue(process.argv, '--classify-command') ??
    process.env['LIBRARY_CLASSIFY_COMMAND'] ??
    config.classifyCommand

  const proceduresPath = join(learningDir, 'procedures.json')
  const planned = planLoopStages({
    learningDir,
    dryRun,
    classifyCommand,
    hasProcedures: await pathExists(proceduresPath),
  })
  const stages =
    retried === undefined ? planned : selectRetryStages(planned, retried.failed)
  const results: StageResult[] = []
  for (const stage of stages) results.push(await runLoopStage(stage))

  const attempts = (retried?.attempts ?? 0) + 1
  const sections = results.map((result) => ({
    title: result.ok ? result.name : `${result.name} (FAILED)`,
    body: result.output.slice(0, 4000),
  }))
  if (retried !== undefined)
    sections.unshift({
      title: 'Retry',
      body: `attempt ${String(attempts)} of ${String(MAX_LOOP_ATTEMPTS)}, after these stages failed on ${retried.date}: ${retried.failed.join(', ')}`,
    })

  const failed = results.filter((result) => !result.ok)

  if (dryRun) {
    console.log(
      sections
        .map((section) => `## ${section.title}\n${section.body}`)
        .join('\n\n'),
    )
  } else {
    const reportPath = await writeLoopReport(reportsDir, date, sections)
    await writeFileAtomically(
      statePath,
      `${JSON.stringify({ date, attempts, failed: failed.map(({ name }) => name) })}\n`,
    )
    console.log(`report: ${reportPath}`)
  }

  console.log(
    `stages: ${String(results.length)}, failed: ${String(failed.length)}`,
  )

  if (failed.length > 0) {
    process.exitCode = 1
  }
}
