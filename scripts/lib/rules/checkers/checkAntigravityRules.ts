import path from 'node:path'
import { toAntigravityRule } from '../converters/toAntigravityRule'
import { toAntigravityRuleFileName } from '../converters/toAntigravityRuleFileName'
import { compareRuleFile } from '../helpers/processors/compareRuleFile'
import { processSourceFile } from '../helpers/processors/processSourceFile'
import { collectUnexpectedRuleFiles } from './collectUnexpectedRuleFiles'

/**
 * Check if Antigravity rules are in sync
 * @param {string[]} sourceFiles - Array of source .mdc files
 * @param {string} sourceDir - Source directory path
 * @param {string} targetDir - Target .agent/rules directory
 * @returns {Promise<string[]>} - Array of error messages
 */
export async function checkAntigravityRules(
  sourceFiles: string[],
  sourceDir: string,
  targetDir: string,
) {
  const errors = []
  const expected = []
  for (const file of sourceFiles) {
    const { parsed, relativePath: rel } = await processSourceFile(
      file,
      sourceDir,
    )
    const targetPath = path.join(targetDir, toAntigravityRuleFileName(rel))
    expected.push(targetPath)

    const { missing, outdated } = await compareRuleFile(
      targetPath,
      toAntigravityRule({
        rel,
        content: parsed.content,
        frontmatter: parsed.frontmatter ?? {},
      }),
    )
    if (missing) errors.push(`Missing Antigravity rule: ${targetPath}`)
    else if (outdated) errors.push(`Outdated Antigravity rule: ${targetPath}`)
  }

  errors.push(...(await collectUnexpectedRuleFiles(targetDir, expected)))
  return errors
}
