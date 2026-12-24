export interface CapabilityTarget {
  id: string
  capability: 'rules' | 'skills' | 'hooks' | 'plugins'
  support: 'supported' | 'unsupported'
  reason?: string
  detectPaths: string[]
  cleanup?: { dir: string; prefix: string }[]
  /** Where copies this target recorded earlier and no longer makes are removed. */
  copiesDir?: string
  /** Copies an earlier release made elsewhere. */
  retiredPaths?: string[]
  links: {
    source: string
    target: string
    method: 'copy' | 'symlink' | 'native'
  }[]
}
