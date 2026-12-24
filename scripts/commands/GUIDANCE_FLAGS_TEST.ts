import assert from 'node:assert/strict'
import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('guidance commands refuse a flag they do not know, and write nothing', async () => {
  const home = await mkdtemp(join(tmpdir(), 'guidance-flags-'))

  for (const [command, flag] of [
    ['sync', '--dryrun'],
    ['sync', '--help'],
    ['rollback', '--run=older'],
    ['doctor', '--config=/elsewhere'],
  ] as const) {
    const { status, stderr } = runCommandInHome(
      home,
      `run-guidance-${command}.ts`,
      flag,
    )
    assert.equal(status, 1)
    assert.ok(stderr.includes(`unknown or incomplete argument ${flag}`), stderr)
  }
  assert.deepEqual(await readdir(home), [])
})

void test('guidance commands still take the flags the scheduled run passes', async () => {
  const home = await mkdtemp(join(tmpdir(), 'guidance-flags-'))
  const { stderr } = runCommandInHome(
    home,
    'run-guidance-sync.ts',
    '--',
    '--config',
    join(home, 'agent-guidance'),
    '--json',
    '--accept-published',
    '--dry-run',
  )
  assert.doesNotMatch(stderr, /unknown or incomplete argument/u)
})
