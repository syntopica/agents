import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { toTranscriptLine as line } from '../lib/library/learning/fixtures/toTranscriptLine'
import { createUsageHome } from './fixtures/createUsageHome'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('auto-park counts every transcript kept, and the commands typed in them', async () => {
  const skillCall = line({
    type: 'assistant',
    message: {
      content: [
        { type: 'tool_use', name: 'Skill', input: { skill: 'claimed' } },
      ],
    },
  })
  const typedCommand = line({
    type: 'user',
    message: {
      content:
        '<command-message>typed</command-message>\n<command-name>/typed</command-name>',
    },
  })
  const { home, library, transcripts } = await createUsageHome()
  const run = (bin: string, ...args: string[]) => {
    const { status, stdout, stderr } = runCommandInHome(
      home,
      bin,
      '--library',
      library,
      ...args,
    )
    assert.equal(status, 0, stderr)
    return stdout
  }
  const counts = join(library, 'learning', 'invocations.json')
  // Another machine shares the library, and this one never saw its sessions.
  await writeFile(counts, '{"other-machine":{"elsewhere":2}}\n')
  await writeFile(
    join(transcripts, 'a.jsonl'),
    `${skillCall}\n${typedCommand}\n`,
  )

  run('run-library-observe.ts')
  const first = await readFile(counts, 'utf8')
  assert.match(run('run-library-observe.ts'), /skipped as unchanged: 1/u)

  assert.equal(await readFile(counts, 'utf8'), first)
  assert.match(first, /"elsewhere": 2/u)
  assert.equal(
    run('run-library-auto.ts', '--dry-run', '--date', '2026-06-01'),
    'would park: 1\n  - unused\n',
  )
})

void test('auto-park counts what Codex read', async () => {
  const { home, library, sessions } = await createUsageHome()
  await writeFile(
    join(sessions, 'rollout-2026-01-02T03-04-05-a.jsonl'),
    `${line({
      type: 'response_item',
      payload: {
        type: 'function_call',
        arguments: 'skillkit read claimed; skillkit read typed',
      },
    })}\n`,
  )

  const observed = runCommandInHome(
    home,
    'run-library-observe-codex.ts',
    '--library',
    library,
  )
  assert.equal(observed.status, 0, observed.stderr)

  const { stdout } = runCommandInHome(
    home,
    'run-library-auto.ts',
    '--library',
    library,
    '--dry-run',
    '--date',
    '2026-06-01',
  )
  assert.equal(stdout, 'would park: 1\n  - unused\n')
})

void test('auto-park parks nothing without a usable measurement', async () => {
  const { home, library } = await createUsageHome()
  const manifest = await readFile(join(library, 'curation.json'), 'utf8')
  const park = () =>
    runCommandInHome(
      home,
      'run-library-auto.ts',
      '--library',
      library,
      '--date',
      '2026-06-01',
    )

  assert.match(park().stdout, /no usage has been measured/u)

  await writeFile(
    join(library, 'learning', 'invocations.json'),
    '<<<<<<< HEAD\n{}\n',
  )
  assert.equal(park().status, 1)
  assert.equal(await readFile(join(library, 'curation.json'), 'utf8'), manifest)
})
