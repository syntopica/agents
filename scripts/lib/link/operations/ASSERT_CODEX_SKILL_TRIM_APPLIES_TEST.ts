import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { CODEX_SKILL_TRIM_MARKERS } from '../constants/CODEX_SKILL_TRIM_MARKERS'
import { assertCodexSkillTrimApplies } from './assertCodexSkillTrimApplies'

void test('a Codex config without its end marker is refused up front', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'codex-trim-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const config = join(root, 'config.toml')

  await assertCodexSkillTrimApplies(config)
  await writeFile(config, `${CODEX_SKILL_TRIM_MARKERS.start}\n`)

  await assert.rejects(assertCodexSkillTrimApplies(config), /left as it is/u)
})
