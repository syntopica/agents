import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Writes a manifest, alone in a temporary directory, for the refresh tests. */
export const createSkillSourceManifestFixture = async (text: string) => {
  const root = await mkdtemp(join(tmpdir(), 'skill-source-refresh-'))
  const path = join(root, 'skills.json')
  await writeFile(path, text)
  return { root, path }
}
