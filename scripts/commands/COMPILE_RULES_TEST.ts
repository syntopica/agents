import assert from 'node:assert/strict'
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createRulesCheckout } from './fixtures/createRulesCheckout'
import { runCommandInCheckout } from './fixtures/runCommandInCheckout'

void test('rules:compile writes each client the frontmatter it loads', async () => {
  const checkout = await createRulesCheckout()
  const output = join(checkout, 'dist', 'global')

  const compiled = runCommandInCheckout(checkout, 'run-compile-rules.ts')
  assert.equal(compiled.status, 0, compiled.stderr)

  assert.deepEqual(
    new Set(await readdir(join(output, '.agent', 'rules'))),
    new Set(['global-always.md', 'lang-ts-types.md']),
  )
  assert.equal(
    await readFile(join(output, '.agent/rules/lang-ts-types.md'), 'utf8'),
    '---\ntrigger: glob\nglobs: "**/*.ts,**/*.tsx"\ndescription: "Types that a reader can trust"\n---\n\n# Types\n\nSee `@global-always.md`.',
  )
  assert.match(
    await readFile(join(output, '.agent/rules/global-always.md'), 'utf8'),
    /^---\ntrigger: always_on\ndescription: /,
  )
  assert.match(
    await readFile(join(output, '.windsurf/rules/lang/ts/types.md'), 'utf8'),
    /\nalwaysApply: false\npriority: medium\n/,
  )
  assert.match(
    await readFile(join(output, '.windsurf/rules/global/always.md'), 'utf8'),
    /\nalwaysApply: true\npriority: high\n/,
  )
  assert.match(
    await readFile(join(output, '.claude/rules/lang/ts/types.md'), 'utf8'),
    /^---\npaths:\n {2}- "\*\*\/\*\.ts"\n {2}- "\*\*\/\*\.tsx"\n---\n/,
  )
})

void test('the generated indexes carry the file rule and whole descriptions', async () => {
  const checkout = await createRulesCheckout()
  const compiled = runCommandInCheckout(checkout, 'run-compile-rules.ts')
  assert.equal(compiled.status, 0, compiled.stderr)

  for (const [name, reference] of [
    ['CLAUDE.md', '@rules/lang/ts/types.mdc'],
    ['AGENTS.md', '@rules/lang/ts/types.mdc'],
    ['WINDSURF.md', '@rules/lang/ts/types.mdc'],
    ['GEMINI.md', '@config/rules/lang-ts-types.md'],
  ] as const) {
    const index = await readFile(
      join(checkout, 'dist', 'markdown', name),
      'utf8',
    )
    assert.ok(index.includes('ONE file = ONE exported unit'), name)
    assert.ok(
      index.includes(`\`${reference}\` — Types that a reader can trust`),
      name,
    )
  }
})

void test('rules:compile removes a retired rule and --check reports one', async () => {
  const checkout = await createRulesCheckout()
  assert.equal(runCommandInCheckout(checkout, 'run-compile-rules.ts').status, 0)
  assert.equal(
    runCommandInCheckout(checkout, 'run-compile-rules.ts', '--check').status,
    0,
  )

  await rm(join(checkout, 'src', 'rules', 'lang'), { recursive: true })
  const stale = runCommandInCheckout(
    checkout,
    'run-compile-rules.ts',
    '--check',
  )
  assert.equal(stale.status, 1)
  for (const leftover of [
    '.agent/rules/lang-ts-types.md',
    '.windsurf/rules/lang/ts/types.md',
  ])
    assert.match(
      stale.stderr,
      new RegExp(`Unexpected generated file: .*${leftover}`),
    )

  assert.equal(runCommandInCheckout(checkout, 'run-compile-rules.ts').status, 0)
  const checked = runCommandInCheckout(
    checkout,
    'run-compile-rules.ts',
    '--check',
  )
  assert.equal(checked.status, 0, checked.stderr)
})

void test('--check names every client whose output is missing or outdated', async () => {
  const checkout = await createRulesCheckout()
  const missing = runCommandInCheckout(
    checkout,
    'run-compile-rules.ts',
    '--check',
  )
  assert.equal(missing.status, 1)
  for (const message of [
    'Missing .cursor/rules directory',
    'Missing generated directory: .claude/rules',
    'Missing Antigravity rule',
    'Missing Windsurf rule',
  ])
    assert.ok(missing.stderr.includes(message), message)

  assert.equal(runCommandInCheckout(checkout, 'run-compile-rules.ts').status, 0)
  await writeFile(
    join(checkout, 'src', 'rules', 'global', 'always.mdc'),
    '---\ndescription: Applies everywhere\nalwaysApply: true\n---\n\n# Changed\n',
  )
  const outdated = runCommandInCheckout(
    checkout,
    'run-compile-rules.ts',
    '--check',
  )
  assert.equal(outdated.status, 1)
  for (const message of [
    'Outdated generated file: .cursor/rules/global/always.mdc',
    'Outdated generated file: .claude/rules/global/always.md',
    'Outdated Antigravity rule',
    'Outdated Windsurf rule',
    'Outdated generated file: ALL_RULES.md',
  ])
    assert.ok(outdated.stderr.includes(message), message)
})

void test('rules:compile refuses a rule Antigravity would cut', async () => {
  const checkout = await createRulesCheckout()
  await writeFile(
    join(checkout, 'src', 'rules', 'lang', 'long.mdc'),
    `---\ndescription: Long\nglobs: **/*.ts\n---\n\n${'word '.repeat(5000)}`,
  )

  const { status, stderr } = runCommandInCheckout(
    checkout,
    'run-compile-rules.ts',
  )

  assert.equal(status, 1)
  assert.match(stderr, /lang\/long\.mdc: \d+ bytes, and Antigravity cuts/)
})
