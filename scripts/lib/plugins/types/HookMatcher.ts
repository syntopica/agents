import type { HookCommand } from './HookCommand'

export interface HookMatcher {
  matcher?: string
  hooks: HookCommand[]
}
