import type { IdeRegistryEntry } from './IdeRegistryEntry'

export interface RuleTarget {
  ide: IdeRegistryEntry
  cleanup?: {
    dir: string
    prefix: string
  }
  /** Where copies this target recorded earlier and no longer makes are removed. */
  copiesDir?: string
  /** Copies an earlier release made elsewhere. */
  retiredPaths?: string[]
  links: {
    target: string
    method: 'copy' | 'symlink'
    source: string
  }[]
}
