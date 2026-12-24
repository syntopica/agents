import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandInCheckout } from './fixtures/runCommandInCheckout'

for (const [bin, source] of [
  ['run-link-rules-global.ts', 'dist/global/.claude/rules'],
  ['run-link-hooks-global.ts', 'dist/plugins'],
  ['run-link-skills-global.ts', 'dist/skills'],
] as const) {
  void test(`${bin} fails and names the source when nothing is built`, async () => {
    const checkout = await mkdtemp(join(tmpdir(), 'link-unbuilt-'))
    await mkdir(join(checkout, 'home', '.claude'), { recursive: true })

    const { status, stderr } = runCommandInCheckout(checkout, bin)

    assert.equal(status, 1)
    assert.ok(stderr.includes(source), stderr)
    assert.deepEqual(await readdir(join(checkout, 'home', '.claude')), [])
  })
}

void test('skills:link removes what it installed and the build dropped, and nothing else', async () => {
  const checkout = await mkdtemp(join(tmpdir(), 'link-skills-'))
  const home = join(checkout, 'home')
  const claude = join(home, '.claude')
  const copies = join(home, '.gemini', 'config', 'skills')
  const agents = join(checkout, 'src', 'agents')
  const skillRoots = ['src/skills', 'dist/skills', 'dist/skills-portable'].map(
    (root) => join(checkout, root, 'core'),
  )

  await mkdir(agents, { recursive: true })
  for (const name of ['kept', 'retired']) {
    await writeFile(join(agents, `${name}.md`), name)
    for (const root of skillRoots) {
      await mkdir(join(root, name), { recursive: true })
      await writeFile(
        join(root, name, 'SKILL.md'),
        `---\nname: ${name}\ndescription: A skill\n---\n`,
      )
    }
  }
  // Installed by the user, under a name an old release used to clean.
  for (const dir of [join(claude, 'skills'), copies]) {
    await mkdir(join(dir, 'react-doctor'), { recursive: true })
    await writeFile(join(dir, 'react-doctor', 'SKILL.md'), 'not from here')
  }

  const first = runCommandInCheckout(checkout, 'run-link-skills-global.ts')
  assert.equal(first.status, 0, first.stderr)
  assert.equal((await readdir(copies)).includes('retired'), true)

  await rm(join(agents, 'retired.md'))
  for (const root of skillRoots)
    await rm(join(root, 'retired'), { recursive: true })
  const second = runCommandInCheckout(checkout, 'run-link-skills-global.ts')
  assert.equal(second.status, 0, second.stderr)

  for (const dir of [join(claude, 'skills'), copies]) {
    assert.deepEqual(
      new Set(await readdir(dir)),
      new Set(['kept', 'react-doctor']),
    )
  }
  assert.deepEqual(await readdir(join(claude, 'agents')), ['kept.md'])
})
