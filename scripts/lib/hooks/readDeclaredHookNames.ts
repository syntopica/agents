import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { FindUnreachableHooksDeclared } from './types/FindUnreachableHooksDeclared'

/** Script basenames that src/hooks/hooks.json registers, in its order. */
export const readDeclaredHookNames = (): string[] => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const declared = JSON.parse(
    readFileSync(path.join(repoRoot, 'src/hooks/hooks.json'), 'utf8'),
  ) as Record<string, FindUnreachableHooksDeclared[]>
  const commands = Object.values(declared)
    .flat()
    .flatMap((entry) => entry.hooks ?? [])
    .flatMap(({ command }) => (command ? [path.basename(command)] : []))
  return [...new Set(commands)]
}
