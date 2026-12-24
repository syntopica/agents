import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandWithEnv } from './fixtures/runCommandWithEnv'

void test('skills:portability reads the library AGENTS_LIBRARY_DIR names', async () => {
  const home = await mkdtemp(join(tmpdir(), 'portability-'))
  const library = join(home, 'library')
  await mkdir(join(library, 'skills', 'broken'), { recursive: true })
  await writeFile(join(library, 'skills', 'broken', 'SKILL.md'), 'no header\n')

  const { status, stdout, stderr } = runCommandWithEnv(
    { HOME: home, AGENTS_LIBRARY_DIR: library },
    'run-audit-skill-portability.ts',
  )

  assert.equal(status, 1, stderr)
  assert.match(stdout, /Skills inspected: 1\n {2}invalid: 1/)
})
