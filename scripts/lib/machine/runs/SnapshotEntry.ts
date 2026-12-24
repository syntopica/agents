export interface SnapshotEntry {
  encoded: string
  path: string
  existed: boolean
  kind?: 'file' | 'directory' | 'symlink'
  /** Permission bits of a file; runs recorded before 2026-12-24 lack them. */
  mode?: number
}
