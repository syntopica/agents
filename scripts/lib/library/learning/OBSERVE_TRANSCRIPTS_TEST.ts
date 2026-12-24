import assert from 'node:assert/strict'
import { mkdir, mkdtemp, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { TRANSCRIPT_WITH_SKILL_CALL } from './fixtures/TRANSCRIPT_WITH_SKILL_CALL'
import { observeTranscripts } from './observeTranscripts'

void test('a transcript seen before its counts were kept gives its counts and no request twice', async () => {
  const root = await mkdtemp(join(tmpdir(), 'observe-'))
  const file = join(root, 'project', 'one.jsonl')
  await mkdir(join(root, 'project'))
  await writeFile(file, TRANSCRIPT_WITH_SKILL_CALL)

  const result = await observeTranscripts(root, {
    [file]: (await stat(file)).mtimeMs,
  })

  assert.deepEqual(result.summary.invocations, { a: 1 })
  assert.deepEqual(result.turns, [])
})

void test('a transcript that is gone when it is read does not stop the rest', async () => {
  const root = await mkdtemp(join(tmpdir(), 'observe-'))
  await mkdir(join(root, 'project'))
  // Listed, and missing for stat: what a file removed in between looks like.
  await symlink(join(root, 'gone'), join(root, 'project', 'gone.jsonl'))
  await writeFile(
    join(root, 'project', 'one.jsonl'),
    TRANSCRIPT_WITH_SKILL_CALL,
  )

  const { summary } = await observeTranscripts(root, {})

  assert.equal(summary.requests, 1)
  assert.deepEqual(summary.invocations, { a: 1 })
})
