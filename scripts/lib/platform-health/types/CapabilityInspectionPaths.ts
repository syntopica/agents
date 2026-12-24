export interface CapabilityInspectionPaths {
  skillsDir?: string
  rulePaths?: string[]
  hookPaths?: string[]
  /** Home whose Claude settings must register the hooks. */
  hookRegistrationHome?: string
  pluginSettingsPath?: string
  mcpConfigPath?: string
  /** The client starts without this file, so its absence means no servers. */
  mcpConfigOptional?: boolean
  securitySettingsPaths?: string[]
}
