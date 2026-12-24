import assert from 'node:assert/strict'
import { mkdir, mkdtemp, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import zlib from 'node:zlib'
import { listCodexRollouts } from '../library/learning/listCodexRollouts'
import { readCodexSkillReadsFromFile } from '../library/learning/readCodexSkillReadsFromFile'
import { countSessions } from './countSessions'
import { ROLLOUT_WITH_SKILL_READ } from './fixtures/ROLLOUT_WITH_SKILL_READ'
import { ZSTD_TEST_OPTIONS } from './fixtures/ZSTD_TEST_OPTIONS'
import { inspectCodexState } from './inspectCodexState'
import { isCodexStateHealthy } from './isCodexStateHealthy'
import { planSessionArchive } from './planSessionArchive'

void test(
  'a compressed session is read, checked and archived like a plain one',
  ZSTD_TEST_OPTIONS,
  async () => {
    const codexDir = await mkdtemp(join(tmpdir(), 'codex-zst-'))
    const sessions = join(codexDir, 'sessions')
    const day = join(sessions, '2026', '01', '02')
    const plain = join(day, 'rollout-2026-01-02T03-04-05-plain.jsonl')
    const cold = join(day, 'rollout-2026-01-02T03-04-05-cold.jsonl.zst')
    const both = join(day, 'rollout-2026-01-02T03-04-05-both.jsonl')
    const compressed = zlib.zstdCompressSync(ROLLOUT_WITH_SKILL_READ)
    await mkdir(day, { recursive: true })
    await writeFile(plain, ROLLOUT_WITH_SKILL_READ)
    await writeFile(cold, compressed)
    await writeFile(both, ROLLOUT_WITH_SKILL_READ)
    await writeFile(`${both}.zst`, compressed)
    const written = new Date('2026-01-02T03:04:05.000Z')
    for (const path of [plain, cold, both, `${both}.zst`])
      await utimes(path, written, written)

    const listed = await listCodexRollouts(sessions)
    assert.deepEqual(new Set(listed), new Set([plain, cold, both]))
    for (const path of listed) {
      assert.deepEqual(await readCodexSkillReadsFromFile(path), { pdf: 1 })
    }

    const report = await inspectCodexState(codexDir)
    assert.equal(report.sessionCount, 3)
    assert.equal(isCodexStateHealthy(report), true)

    const { entries, skippedMalformed } = await planSessionArchive(sessions, {
      retentionDays: 90,
      now: new Date('2026-08-18T12:00:00.000Z'),
    })
    assert.deepEqual(skippedMalformed, [])
    // Both files of a session move together, and count as one.
    assert.equal(entries.length, 4)
    assert.equal(countSessions(entries), 3)
  },
)

void test(
  'a damaged compressed session is malformed, and one nobody could open is not',
  ZSTD_TEST_OPTIONS,
  async () => {
    const codexDir = await mkdtemp(join(tmpdir(), 'codex-zst-'))
    const sessions = join(codexDir, 'sessions')
    const damaged = join(sessions, 'damaged.jsonl.zst')
    await mkdir(sessions)
    await writeFile(damaged, 'not zstd')

    const broken = await inspectCodexState(codexDir)
    assert.deepEqual(
      broken.malformedSessions.map(({ path }) => path),
      [damaged],
    )
    assert.equal(await readCodexSkillReadsFromFile(damaged), undefined)

    await writeFile(join(sessions, 'closed.jsonl'), ROLLOUT_WITH_SKILL_READ, {
      mode: 0o000,
    })
    const { malformedSessions, unreadSessions } =
      await inspectCodexState(codexDir)
    // The superuser reads it anyway.
    assert.equal(unreadSessions, process.getuid?.() === 0 ? 0 : 1)
    assert.equal(malformedSessions.length, 1)
  },
)
