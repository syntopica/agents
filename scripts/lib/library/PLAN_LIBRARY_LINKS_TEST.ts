import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { planLibraryLinks } from './planLibraryLinks'
import type { CurationManifest } from './types/CurationManifest'

void test('a skill inside an adopted bundle follows its own entry when it has one', async () => {
  const root = await mkdtemp(join(tmpdir(), 'library-plan-'))
  for (const name of ['plain', 'parked', 'codexOnly']) {
    await mkdir(join(root, 'bundle', name), { recursive: true })
    await writeFile(join(root, 'bundle', name, 'SKILL.md'), name)
  }
  const manifest: CurationManifest = {
    version: 1,
    entries: {
      bundle: { state: 'adopted' },
      'bundle/parked': { state: 'parked' },
      'bundle/codexOnly': { state: 'adopted', targets: ['codex'] },
      gone: { state: 'adopted' },
    },
  }

  const { links, missing } = await planLibraryLinks(manifest, root, 'claude', [
    'bundle',
    'gone',
  ])

  assert.deepEqual(
    links.map(({ entryKey }) => entryKey),
    ['bundle/plain'],
  )
  assert.equal(missing.length, 1)
  assert.match(missing[0] ?? '', /^gone has no directory/u)
})
