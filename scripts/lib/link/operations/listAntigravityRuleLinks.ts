import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { toAntigravityRuleFileName } from '../../rules/converters/toAntigravityRuleFileName'
import type { RuleTarget } from '../types/RuleTarget'

/** One copy per rule, so rule files the user keeps in `targetDir` stay. */
export const listAntigravityRuleLinks = (
  root: string,
  targetDir: string,
): RuleTarget['links'] => {
  const sources = path.join(root, 'src', 'rules')
  if (!existsSync(sources)) return []
  return readdirSync(sources, { recursive: true, encoding: 'utf8' })
    .filter((rel) => rel.endsWith('.mdc'))
    .map(toAntigravityRuleFileName)
    .toSorted((a, b) => a.localeCompare(b))
    .map((name) => ({
      source: path.join(root, 'dist', 'global', '.agent', 'rules', name),
      target: path.join(targetDir, name),
      method: 'copy',
    }))
}
