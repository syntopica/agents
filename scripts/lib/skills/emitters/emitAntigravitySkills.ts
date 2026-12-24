import { promises as fs } from 'node:fs'
import { copyDirRecursive } from '../../../operations/copyDirRecursive'
import { listFilesRecursive } from '../../fs/operations/listFilesRecursive'
import { rewriteAntigravityRuleRefs } from '../../rules/antigravity/transformers/rewriteAntigravityRuleRefs'

/** The portable skills, with every rule reference at the path Antigravity installs it. */
export const emitAntigravitySkills = async (
  portableDir: string,
  antigravityDir: string,
) => {
  await fs.rm(antigravityDir, { recursive: true, force: true })
  await copyDirRecursive(portableDir, antigravityDir)
  for (const file of await listFilesRecursive(antigravityDir)) {
    if (!file.endsWith('.md')) continue
    const content = await fs.readFile(file, 'utf8')
    await fs.writeFile(
      file,
      rewriteAntigravityRuleRefs(content, '~/.gemini/config/rules/'),
    )
  }
}
