import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createLibraryHome } from './fixtures/createLibraryHome'

void test('a dry run and a failed run leave the compiled skills in use alone', async () => {
  const { library, linkDir, writeSkill, curate, link } =
    await createLibraryHome()
  const installed = async () =>
    readFile(join(linkDir, 'alpha', 'SKILL.md'), 'utf8')
  assert.equal(link('codex').status, 0)
  assert.match(await installed(), /first/u)

  await writeSkill('alpha', 'second')
  assert.equal(link('codex', '--dry-run').status, 0)
  assert.match(await installed(), /first/u)

  await mkdir(join(library, 'skills', 'broken'))
  await curate({ alpha: 'adopted', beta: 'adopted', broken: 'adopted' })
  assert.equal(link('codex').status, 1)
  assert.match(await installed(), /first/u)

  await curate({ alpha: 'adopted', beta: 'adopted' })
  assert.equal(link('codex').status, 0)
  assert.match(await installed(), /second/u)
  assert.deepEqual(await readdir(join(library, 'compiled', 'codex')), [
    'skills',
  ])
})

for (const target of ['antigravity', 'codex', 'claude']) {
  void test(`parking a skill removes it from ${target}, and nothing else`, async () => {
    const { linkDir, curate, link } = await createLibraryHome()
    await mkdir(join(linkDir, 'theirs'), { recursive: true })
    await writeFile(join(linkDir, 'theirs', 'SKILL.md'), 'not from here')
    assert.equal(link(target).status, 0)
    assert.deepEqual(
      new Set(await readdir(linkDir)),
      new Set(['alpha', 'beta', 'theirs']),
    )

    await curate({ alpha: 'adopted', beta: 'parked' })
    assert.equal(link(target, '--dry-run').status, 0)
    assert.equal((await readdir(linkDir)).includes('beta'), true)
    const { status, stderr } = link(target)
    assert.equal(status, 0)
    assert.match(stderr, /removed parked skill beta/u)
    assert.deepEqual(
      new Set(await readdir(linkDir)),
      new Set(['alpha', 'theirs']),
    )
  })
}
