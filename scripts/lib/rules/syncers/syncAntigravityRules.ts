import { promises as fs } from 'node:fs'
import path from 'node:path'
import { ensureDir } from '../../fs/operations/ensureDir'
import { toAntigravityRule } from '../converters/toAntigravityRule'
import { toAntigravityRuleFileName } from '../converters/toAntigravityRuleFileName'
import { processSourceFile } from '../helpers/processors/processSourceFile'

/**
 * Sync rules to Antigravity format (.agent/rules/)
 * @param {string[]} sourceFiles - Array of source .mdc files
 * @param {string} sourceDir - Source directory path
 * @param {string} targetDir - Target .agent/rules directory
 */
export async function syncAntigravityRules(
  sourceFiles: string[],
  sourceDir: string,
  targetDir: string,
) {
  await fs.rm(targetDir, { recursive: true, force: true })
  await ensureDir(targetDir)
  for (const file of sourceFiles) {
    const { parsed, relativePath: rel } = await processSourceFile(
      file,
      sourceDir,
    )
    await fs.writeFile(
      path.join(targetDir, toAntigravityRuleFileName(rel)),
      toAntigravityRule({
        rel,
        content: parsed.content,
        frontmatter: parsed.frontmatter ?? {},
      }),
    )
  }
}
