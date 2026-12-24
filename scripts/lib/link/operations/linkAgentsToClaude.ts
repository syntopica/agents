import { promises as fs } from 'node:fs'
import path from 'node:path'
import { linkOneWithBackup } from './linkOneWithBackup'
import { pathExists } from './pathExists'
import { removeDanglingNamespaceLinks } from './removeDanglingNamespaceLinks'
import type { LinkAgentsToClaudeInput } from './types/LinkAgentsToClaudeInput'

export const linkAgentsToClaude = async ({
  srcAgentsDir,
  targetAgentsDir,
}: LinkAgentsToClaudeInput): Promise<string[]> => {
  if (!(await pathExists(srcAgentsDir))) return []
  await fs.mkdir(targetAgentsDir, { recursive: true })

  const entries = await fs.readdir(srcAgentsDir, { withFileTypes: true })
  const linked: string[] = []

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue
    const source = path.join(srcAgentsDir, entry.name)
    const target = path.join(targetAgentsDir, entry.name)
    const result = await linkOneWithBackup({ source, target })
    if (result.status !== 'unchanged') {
      linked.push(entry.name)
    }
  }

  const retired = await removeDanglingNamespaceLinks(
    targetAgentsDir,
    srcAgentsDir,
  )
  if (retired.length > 0) {
    console.log(
      `- claude: removed links to retired agents (${retired.join(', ')})`,
    )
  }

  return linked
}
