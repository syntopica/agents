import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createSessionRollout } from '../lib/codex-state/fixtures/createSessionRollout'
import { ROLLOUT_WITH_SKILL_READ } from '../lib/codex-state/fixtures/ROLLOUT_WITH_SKILL_READ'
import { runCommandWithEnv } from './fixtures/runCommandWithEnv'

void test('every Codex command works on the folder CODEX_HOME names', async () => {
  const home = await mkdtemp(join(tmpdir(), 'codex-home-'))
  const codexDir = join(home, 'elsewhere')
  const sessions = join(codexDir, 'sessions')
  await createSessionRollout(
    sessions,
    '2025/01/01/rollout-2025-01-01T00-00-00-old.jsonl',
  )
  await writeFile(join(sessions, 'broken.jsonl'), '{broken')
  await writeFile(join(sessions, 'reads.jsonl'), ROLLOUT_WITH_SKILL_READ)
  const output = (bin: string, ...args: string[]) =>
    runCommandWithEnv({ HOME: home, CODEX_HOME: codexDir }, bin, ...args).stdout

  assert.match(
    output('run-codex-state-doctor.ts', '--json'),
    /"sessionCount": 3/u,
  )
  assert.match(output('run-codex-state-repair.ts'), /"malformedSessions": 1/u)
  assert.match(output('run-codex-session-archive.ts'), /"sessions": 1/u)
  // Whether it may go on depends on the Codex sessions of this machine.
  assert.ok(
    output('run-codex-session-restore.ts', '--run', 'one').includes(
      `"runDir": "${join(codexDir, 'session-archive', 'one')}"`,
    ),
  )
  assert.match(
    output('run-library-observe-codex.ts', '--dry-run'),
    /rollouts scanned: 3/u,
  )
})
