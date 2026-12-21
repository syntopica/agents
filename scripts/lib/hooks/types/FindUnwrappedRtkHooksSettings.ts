export interface FindUnwrappedRtkHooksSettings {
  hooks?: {
    PreToolUse?: { hooks?: { command?: string }[] }[]
  }
}
