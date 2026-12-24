import { join } from 'node:path'
import { listCodexRollouts } from '../library/learning/listCodexRollouts'
import { ROLLOUT_READ_BATCH } from './constants/ROLLOUT_READ_BATCH'
import { inspectRollout } from './inspectRollout'
import { listCodexDatabases } from './listCodexDatabases'
import { runSqliteIntegrityCheck } from './runSqliteIntegrityCheck'
import type { CodexStateReport } from './types/CodexStateReport'
import type { InspectedRollout } from './types/InspectedRollout'

export const inspectCodexState = async (
  codexDir: string,
): Promise<CodexStateReport> => {
  const databases = await Promise.all(
    (await listCodexDatabases(codexDir)).map((name) =>
      runSqliteIntegrityCheck(join(codexDir, name)),
    ),
  )
  const rolloutPaths = (
    await listCodexRollouts(join(codexDir, 'sessions'))
  ).toSorted((left, right) => left.localeCompare(right))
  const rollouts: InspectedRollout[] = []
  for (let at = 0; at < rolloutPaths.length; at += ROLLOUT_READ_BATCH) {
    const batch = rolloutPaths.slice(at, at + ROLLOUT_READ_BATCH)
    rollouts.push(
      ...(await Promise.all(batch.map((path) => inspectRollout(path)))),
    )
  }
  const findings = rollouts.map(({ finding }) => finding)

  return {
    codexDir,
    databases,
    sessionCount: rolloutPaths.length,
    sessionBytes: rollouts.reduce((total, { bytes }) => total + bytes, 0),
    malformedSessions: findings.filter(({ status }) => status === 'malformed'),
    unreadSessions: findings.filter(({ status }) => status === 'unread').length,
  }
}
