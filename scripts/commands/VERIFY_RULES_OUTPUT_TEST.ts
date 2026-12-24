import assert from 'node:assert/strict'
import { rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { ROOT } from '../constants/ROOT'
import { createSkillsCheckout } from './fixtures/createSkillsCheckout'
import { runCommandInCheckout } from './fixtures/runCommandInCheckout'

void test('rules:verify accepts complete indexes and rejects a missing or emptied one', async (t) => {
  const checkout = await createSkillsCheckout()
  t.after(() => rm(checkout, { recursive: true }))
  const verify = () =>
    runCommandInCheckout(
      checkout,
      'run-verify-rules-output.ts',
      '--skip-golden',
    )
  assert.equal(verify().status, 0, verify().stderr)

  await writeFile(join(checkout, 'dist', 'markdown', 'AGENTS.md'), '# Agents\n')
  const emptied = verify()
  assert.equal(emptied.status, 1)
  assert.match(emptied.stderr, /AGENTS\.md[^]*Rules index/u)

  await rm(join(checkout, 'dist', 'markdown', 'AGENTS.md'))
  const missing = verify()
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /AGENTS\.md[^]*missing/u)
})

void test('the gates run when the path of the repository has a space', async (t) => {
  const checkout = await createSkillsCheckout()
  t.after(() => rm(checkout, { recursive: true }))
  await symlink(ROOT, join(checkout, 'repository'))
  await rm(join(checkout, 'dist', 'markdown', 'CLAUDE.md'))

  for (const bin of ['run-verify-rules-output.ts', 'run-validate-skills.ts']) {
    const { status, stderr } = runCommandInCheckout(
      checkout,
      bin,
      '--skip-golden',
    )
    assert.equal(status, 1)
    assert.match(stderr, /CLAUDE\.md/u)
  }
})
