/** Mirrors the policy the security domain writes: both switches are the owner's choice. */
export const hasSafeClaudePolicy = (settings: Record<string, unknown>) => {
  const permissions = settings['permissions']
  return (
    typeof permissions === 'object' &&
    permissions !== null &&
    (permissions as Record<string, unknown>)['defaultMode'] === 'auto' &&
    typeof settings['skipDangerousModePermissionPrompt'] === 'boolean' &&
    typeof settings['remoteControlAtStartup'] === 'boolean'
  )
}
