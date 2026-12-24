import { writeFile } from 'node:fs/promises'
import { LLMS_TXT } from '../constants/LLMS_TXT'
import { SRC_SKILLS_DIR } from '../constants/SRC_SKILLS_DIR'
import { collectLlmsSkills } from '../lib/skills/loaders/collectLlmsSkills'
import { buildLlmsTxt } from './buildLlmsTxt'

export const main = async () => {
  const skills = await collectLlmsSkills(SRC_SKILLS_DIR)
  await writeFile(LLMS_TXT, buildLlmsTxt(skills))
  console.log(`Wrote ${LLMS_TXT} (${String(skills.length)} skills).`)
}
