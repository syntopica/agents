export interface KeepUserCodexKeysInput {
  /** The config as it is now. */
  contents: string
  /** The rendered servers that replace their tables. */
  toml: string
  /** Those of them that are now reached somewhere else. */
  moved: Set<string>
}
