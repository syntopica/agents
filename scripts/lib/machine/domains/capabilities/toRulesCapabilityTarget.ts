import type { RuleTarget } from '../../../link/types/RuleTarget'
import type { CapabilityTarget } from './types/CapabilityTarget'

export const toRulesCapabilityTarget = ({
  ide,
  ...copies
}: RuleTarget): CapabilityTarget => ({
  id: `${ide.id}-rules`,
  capability: 'rules',
  support: 'supported',
  detectPaths: ide.detectPaths ?? (ide.rootDir ? [ide.rootDir] : []),
  ...copies,
})
