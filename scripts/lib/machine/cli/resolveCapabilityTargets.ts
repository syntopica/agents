import { HOOKS_DIST_DIR } from '../../../commands/constants/HOOKS_DIST_DIR'
import { CANONICAL_HOOKS_DIR } from '../../link/constants/CANONICAL_HOOKS_DIR'
import { CANONICAL_SKILLS_DIR } from '../../link/constants/CANONICAL_SKILLS_DIR'
import { IDE_RULE_TARGETS } from '../../link/constants/IDE_RULE_TARGETS'
import { toRulesCapabilityTarget } from '../domains/capabilities/toRulesCapabilityTarget'
import type { CapabilityTarget } from '../domains/capabilities/types/CapabilityTarget'

export const resolveCapabilityTargets = (): CapabilityTarget[] => [
  ...IDE_RULE_TARGETS.map(toRulesCapabilityTarget),
  {
    id: 'canonical-hooks',
    capability: 'hooks',
    support: 'supported',
    detectPaths: [],
    links: [
      { source: HOOKS_DIST_DIR, target: CANONICAL_HOOKS_DIR, method: 'copy' },
    ],
  },
  {
    id: 'canonical-skills',
    capability: 'skills',
    support: 'supported',
    detectPaths: [],
    links: [
      {
        source: CANONICAL_SKILLS_DIR,
        target: CANONICAL_SKILLS_DIR,
        method: 'native',
      },
    ],
  },
]
