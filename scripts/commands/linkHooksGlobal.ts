import { HOOKS_DIST_DIR } from '../constants/HOOKS_DIST_DIR'
import { inspectInstalledCodexHooks } from '../lib/hooks/inspectInstalledCodexHooks'
import { CANONICAL_HOOKS_DIR } from '../lib/link/constants/CANONICAL_HOOKS_DIR'
import { CODEX_HOME } from '../lib/link/constants/CODEX_HOME'
import { applyCapabilityLinks } from '../lib/machine/domains/capabilities/applyCapabilityLinks'
import { assertLinkSourcesExist } from '../lib/machine/domains/capabilities/assertLinkSourcesExist'
import type { CapabilityTarget } from '../lib/machine/domains/capabilities/types/CapabilityTarget'

/**
 * Copy built hooks into the canonical hooks directory, mirroring skills:link.
 *
 * Hooks reach Claude Code only through settings.json or an installed plugin, and
 * pointing either at a repo path makes them silently dead the moment the repo
 * moves. Settings should reference ~/.agents/hooks/<name> instead.
 */
export const main = async () => {
  const links: CapabilityTarget['links'] = [
    { source: HOOKS_DIST_DIR, target: CANONICAL_HOOKS_DIR, method: 'copy' },
  ]
  await assertLinkSourcesExist(links)
  await applyCapabilityLinks({
    id: 'canonical-hooks',
    capability: 'hooks',
    support: 'supported',
    detectPaths: [],
    links,
  })
  console.log(`Hooks -> ${CANONICAL_HOOKS_DIR}`)
  console.log(
    'Point ~/.claude/settings.json at that path so hooks survive a repo move.',
  )
  const issues = await inspectInstalledCodexHooks(
    CODEX_HOME,
    CANONICAL_HOOKS_DIR,
    process.cwd(),
  )
  if (issues.length > 0) {
    console.error(JSON.stringify({ codexHookRegistrationIssues: issues }))
    process.exitCode = 1
  }
}
