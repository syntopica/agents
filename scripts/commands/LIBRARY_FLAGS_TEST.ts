import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createLibraryHome } from './fixtures/createLibraryHome'
import { runCommandInHome } from './fixtures/runCommandInHome'

for (const name of [
  'auto',
  'classify',
  'curate',
  'loop',
  'observe-codex',
  'observe',
  'router-audit',
  'seed',
  'triggers',
]) {
  void test(`library:${name} refuses a flag it does not know and writes nothing`, async () => {
    const home = await mkdtemp(join(tmpdir(), 'library-flags-'))
    const { status, stderr } = runCommandInHome(
      home,
      `run-library-${name}.ts`,
      '--dryrun',
    )
    assert.equal(status, 1)
    assert.match(stderr, /unknown or incomplete argument --dryrun/u)
    assert.deepEqual(await readdir(home), [])
  })
}

void test('library:auto parks nothing when the idle days or the date are not usable', async () => {
  const { library, home } = await createLibraryHome()
  const manifest = join(library, 'curation.json')
  const idle = {
    version: 1,
    entries: { alpha: { state: 'adopted', decidedAt: '2026-01-01' } },
  }
  await writeFile(manifest, JSON.stringify(idle))
  await mkdir(join(library, 'learning'))
  await writeFile(
    join(library, 'learning', 'invocations.json'),
    '{"machine":{"beta":1}}',
  )
  const auto = (...args: string[]) =>
    runCommandInHome(home, 'run-library-auto.ts', '--library', library, ...args)

  assert.match(auto('--idle-days', '30d').stderr, /--idle-days expects/u)
  assert.match(auto('--date', 'today').stderr, /--date expects/u)
  assert.deepEqual(JSON.parse(await readFile(manifest, 'utf8')), idle)

  const { status, stdout } = auto('--idle-days', '30')
  assert.equal(status, 0)
  assert.match(stdout, /parked: 1/u)
})
