import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, open, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { TRANSCRIPT_WITH_SKILL_CALL } from '../lib/library/learning/fixtures/TRANSCRIPT_WITH_SKILL_CALL'
import { createLibraryHome } from './fixtures/createLibraryHome'
import { runCommandInHome } from './fixtures/runCommandInHome'
import { startCommandInHome } from './fixtures/startCommandInHome'

void test('library:triggers keeps what was learned when no transcript was read', async () => {
  const { home, library } = await createLibraryHome()
  const manifest = join(library, 'curation.json')
  const learned =
    '{"version":1,"entries":{"alpha":{"state":"adopted","triggers":["do alpha"]}}}'
  await writeFile(manifest, learned)

  const { status, stderr } = runCommandInHome(
    home,
    'run-library-triggers.ts',
    '--library',
    library,
  )

  assert.equal(status, 1)
  assert.match(stderr, /no transcript was read/u)
  assert.equal(await readFile(manifest, 'utf8'), learned)
})

void test(
  'a curation saved while library:triggers scans is kept',
  { timeout: 60_000 },
  async () => {
    const { home, library, curate } = await createLibraryHome()
    const project = join(home, '.claude', 'projects', 'one')
    await mkdir(project, { recursive: true })
    // Writing to a pipe waits for its reader, so the scan is open right here.
    const transcript = join(project, 'one.jsonl')
    execFileSync('mkfifo', [transcript])
    const done = startCommandInHome(
      home,
      'run-library-triggers.ts',
      '--library',
      library,
    )
    const pipe = await open(transcript, 'w')
    await curate({ alpha: 'adopted', beta: 'parked' })
    await pipe.writeFile(TRANSCRIPT_WITH_SKILL_CALL)
    await pipe.close()

    assert.equal(await done, 0)
    assert.match(
      await readFile(join(library, 'curation.json'), 'utf8'),
      /"beta": \{\s*"state": "parked"/u,
    )
  },
)
