import assert from 'node:assert/strict'
import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createSkillsCheckout } from './fixtures/createSkillsCheckout'
import { FAKE_SKILLS_REF } from './fixtures/FAKE_SKILLS_REF'
import { installFakeTool } from './fixtures/installFakeTool'
import { runCommandInCheckout } from './fixtures/runCommandInCheckout'

void test('an invalid first skill fails the check, and only a missing validator skips it', async (t) => {
  const checkout = await createSkillsCheckout()
  t.after(() => rm(checkout, { recursive: true }))
  const validate = () =>
    runCommandInCheckout(checkout, 'run-validate-skills.ts', '--skip-golden')
  const bin = join(checkout, 'home', 'bin')
  await installFakeTool(join(bin, 'pipx'), 'exit 1')
  await installFakeTool(join(bin, 'skills-ref'), 'exit 127')
  const skipped = validate()
  assert.equal(skipped.status, 0)
  assert.match(skipped.stderr, /validator not found/u)

  await installFakeTool(
    join(checkout, '.venv-validate', 'bin', 'agentskills'),
    FAKE_SKILLS_REF,
  )
  assert.match(validate().stdout, /agentskills OK \(2 skills, method: venv\)/u)

  await writeFile(
    join(checkout, 'dist', 'skills-portable', 'first', 'SKILL.md'),
    'broken\n',
  )
  const { status, stderr } = validate()
  assert.equal(status, 1)
  assert.match(stderr, /invalid .*first/u)
  assert.doesNotMatch(stderr, /second/u)
})

void test('a skill path with a space reaches a validator that is on the PATH', async (t) => {
  const checkout = await createSkillsCheckout()
  t.after(() => rm(checkout, { recursive: true }))
  const bin = join(checkout, 'home', 'bin')
  await installFakeTool(join(bin, 'pipx'), 'exit 1')
  await installFakeTool(join(bin, 'skills-ref'), FAKE_SKILLS_REF)

  const validated = runCommandInCheckout(
    checkout,
    'run-validate-skills.ts',
    '--skip-golden',
  )
  assert.equal(validated.status, 0, validated.stderr)
  assert.match(validated.stdout, /agentskills OK \(2 skills, method: path\)/u)

  const prompt = runCommandInCheckout(checkout, 'run-to-prompt.ts')
  assert.equal(prompt.status, 0, prompt.stderr)
  assert.match(prompt.stdout, /to-prompt .*skills checkout-.*first/u)

  // Under pipx the same tool is reached as `pipx run skills-ref ...`.
  await installFakeTool(join(bin, 'pipx'), `shift 2${FAKE_SKILLS_REF}`)
  assert.match(
    runCommandInCheckout(checkout, 'run-to-prompt.ts').stdout,
    /to-prompt .*second/u,
  )
})
