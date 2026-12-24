import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { findUnreachableHooks } from '../hooks/findUnreachableHooks'
import { readDeclaredHookNames } from '../hooks/readDeclaredHookNames'

/** Managed hooks Claude Code never runs; all of them when its settings cannot be read. */
export const findUnregisteredClaudeHooks = (home: string): string[] => {
  if (!existsSync(join(home, '.claude', 'settings.json')))
    return readDeclaredHookNames()
  try {
    return findUnreachableHooks(home)
  } catch {
    return readDeclaredHookNames()
  }
}
