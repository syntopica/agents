import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandInCheckout } from './fixtures/runCommandInCheckout'

void test('a failing Python test of any skill fails skills:test', async (t) => {
  const checkout = await mkdtemp(join(tmpdir(), 'skill-scripts-'))
  t.after(() => rm(checkout, { recursive: true }))
  for (const [skill, value] of [
    ['first', 'True'],
    ['second', 'False'],
  ] as const) {
    const suite = join(checkout, `src/skills/core/${skill}/scripts/tests`)
    await mkdir(suite, { recursive: true })
    await writeFile(
      join(suite, 'test_one.py'),
      `import unittest\n\nclass One(unittest.TestCase):\n    def test_one(self):\n        self.assertTrue(${value})\n`,
    )
  }
  const failed = runCommandInCheckout(checkout, 'run-test-skill-scripts.ts')
  assert.equal(failed.status, 1)
  assert.match(failed.stdout, /core\/second/u)

  await rm(join(checkout, 'src/skills/core/second'), { recursive: true })
  const passed = runCommandInCheckout(checkout, 'run-test-skill-scripts.ts')
  assert.equal(passed.status, 0, passed.stderr)
  assert.match(passed.stdout, /1 Python suites passed/u)
})
