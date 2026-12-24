import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { LLMS_TXT } from '../constants/LLMS_TXT'
import { ROOT } from '../constants/ROOT'
import { SRC_SKILLS_DIR } from '../constants/SRC_SKILLS_DIR'
import { collectLlmsSkills } from '../lib/skills/loaders/collectLlmsSkills'
import { buildLlmsTxt } from './buildLlmsTxt'

void test('llms.txt matches the tracked skills; run pnpm run skills:llms if not', async () => {
  const skills = await collectLlmsSkills(SRC_SKILLS_DIR)
  const current = readFileSync(LLMS_TXT, 'utf8')

  assert.equal(current, buildLlmsTxt(skills))
  const files = current.match(/^ {2}\S+SKILL\.md$/gm) ?? []
  assert.equal(files.length, skills.length)
  for (const file of files) assert.ok(existsSync(join(ROOT, file.trim())), file)
  assert.doesNotMatch(current, /: [|>][+-]?$/m)
})
