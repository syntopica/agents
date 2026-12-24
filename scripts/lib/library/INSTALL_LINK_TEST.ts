import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readlink, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { installLink } from './installLink'

void test('only a symlink into the library is repointed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'install-link-'))
  const library = join(root, 'library')
  const linkDir = join(root, 'skills')
  const target = join(library, 'skills', 'new')
  const mine = join(root, 'mine')
  await mkdir(target, { recursive: true })
  await mkdir(mine)
  await mkdir(linkDir)
  await symlink(library, join(root, 'alias'))
  await symlink(mine, join(linkDir, 'mine'))
  // Its skill was removed from the library, so it points at nothing.
  await symlink(join(library, 'skills', 'old'), join(linkDir, 'stale'))
  await symlink(
    join(root, 'alias', 'skills', 'new'),
    join(linkDir, 'throughAlias'),
  )

  const install = async (name: string) =>
    (
      await installLink(
        { name, target, entryKey: name, logicalName: name },
        linkDir,
        library,
        false,
      )
    ).kind

  assert.equal(await install('mine'), 'foreign')
  assert.equal(await readlink(join(linkDir, 'mine')), mine)
  for (const name of ['stale', 'throughAlias', 'fresh']) {
    assert.equal(await install(name), 'created')
    assert.equal(await readlink(join(linkDir, name)), target)
    assert.equal(await install(name), 'unchanged')
  }
})
