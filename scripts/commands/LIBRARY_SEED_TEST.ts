import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('library:seed keeps a curation.json it cannot use, and seeds a missing one', async () => {
  const home = await mkdtemp(join(tmpdir(), 'library-seed-'))
  const manifest = join(home, 'curation.json')
  const rules = join(home, 'rules')
  await mkdir(rules)
  await writeFile(
    join(home, '.skill-lock.json'),
    JSON.stringify({ skills: { example: { source: 'owner/repo' } } }),
  )
  const seed = () =>
    runCommandInHome(
      home,
      'run-library-seed.ts',
      '--library',
      home,
      '--rules',
      rules,
    )

  for (const contents of [
    '<<<<<<< HEAD\n{}\n',
    '',
    '{"version":1,"entries":{"example":{"state":"nonsense"}}}',
  ]) {
    await writeFile(manifest, contents)
    const { status, stderr } = seed()
    assert.equal(status, 1)
    assert.match(stderr, /curation\.json was left as it is/u)
    assert.equal(await readFile(manifest, 'utf8'), contents)
  }

  const fresh = await mkdtemp(join(tmpdir(), 'library-seed-fresh-'))
  await writeFile(
    join(fresh, '.skill-lock.json'),
    await readFile(join(home, '.skill-lock.json')),
  )
  const { status, stderr } = runCommandInHome(
    fresh,
    'run-library-seed.ts',
    '--library',
    fresh,
    '--rules',
    rules,
  )
  assert.equal(status, 0, stderr)
  assert.match(await readFile(join(fresh, 'curation.json'), 'utf8'), /entries/u)
})
