import { homedir } from 'node:os'
import { ROOT } from '../constants/ROOT'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { MACHINE_DIFF_FLAGS } from '../lib/machine/cli/constants/MACHINE_DIFF_FLAGS'
import { flagValue } from '../lib/machine/cli/flagValue'
import { loadMcpManifest } from '../lib/machine/cli/loadMcpManifest'
import { loadPluginsManifest } from '../lib/machine/cli/loadPluginsManifest'
import { loadSecurityManifest } from '../lib/machine/cli/loadSecurityManifest'
import { loadServicesManifest } from '../lib/machine/cli/loadServicesManifest'
import { machinePlanHelp } from '../lib/machine/cli/machinePlanHelp'
import { resolveCapabilityTargets } from '../lib/machine/cli/resolveCapabilityTargets'
import { resolveClaudeSettingsPaths } from '../lib/machine/cli/resolveClaudeSettingsPaths'
import { resolveOwnedPath } from '../lib/machine/cli/resolveOwnedPath'
import { resolvePluginsPaths } from '../lib/machine/cli/resolvePluginsPaths'
import { resolveSelectedDomains } from '../lib/machine/cli/resolveSelectedDomains'
import { resolveServicesPaths } from '../lib/machine/cli/resolveServicesPaths'
import { resolveTargetPaths } from '../lib/machine/cli/resolveTargetPaths'
import { toOwnedByTarget } from '../lib/machine/cli/toOwnedByTarget'
import { collectMissingTargetSources } from '../lib/machine/domains/capabilities/collectMissingTargetSources'
import { planCapabilityLinks } from '../lib/machine/domains/capabilities/planCapabilityLinks'
import { toCapabilitiesDomainResult } from '../lib/machine/domains/capabilities/toCapabilitiesDomainResult'
import { applySelectedMcp } from '../lib/machine/domains/mcp/applySelectedMcp'
import { preview } from '../lib/machine/domains/mcp/preview'
import { toMcpDomainResult } from '../lib/machine/domains/mcp/toMcpDomainResult'
import { runPluginsDiff } from '../lib/machine/domains/plugins/runPluginsDiff'
import { planClaudeSettings } from '../lib/machine/domains/security/planClaudeSettings'
import { readClaudeSettings } from '../lib/machine/domains/security/readClaudeSettings'
import { read as readServices } from '../lib/machine/domains/services/read'
import { toServicesDomainResult } from '../lib/machine/domains/services/toServicesDomainResult'
import { resolveInstanceDir } from '../lib/machine/instance/resolveInstanceDir'
import { readOwned } from '../lib/machine/ownership/readOwned'
import { isMachineProfile } from '../lib/machine/profiles/isMachineProfile'
import { MACHINE_PROFILES } from '../lib/machine/profiles/MACHINE_PROFILES'
import { selectProfileDomains } from '../lib/machine/profiles/selectors/selectProfileDomains'
import { printRunReport } from '../lib/machine/report/printRunReport'
import { toFailedRunReport } from '../lib/machine/report/toFailedRunReport'
import { toRunReport } from '../lib/machine/report/toRunReport'
import type { DomainResult } from '../lib/machine/types/DomainResult'

export const main = async () => {
  if (process.argv.slice(2).some((arg) => arg === '--help' || arg === '-h')) {
    console.log(machinePlanHelp('diff'))
    return
  }
  assertKnownFlags(process.argv, MACHINE_DIFF_FLAGS)

  const home = homedir()
  const asJson = process.argv.includes('--json')
  const flag = flagValue(process.argv, '--instance')

  const instanceDir = resolveInstanceDir({
    ...(flag === undefined ? {} : { flag }),
    env: process.env,
    root: ROOT,
  })

  const requested = flagValue(process.argv, '--profile') ?? 'full'

  const fail = (messages: string[]) => {
    printRunReport(
      toFailedRunReport({ runId: 'diff', profile: requested, messages }),
      asJson,
    )
  }

  if (!isMachineProfile(requested)) {
    fail([`unknown profile ${requested}; expected full or lite`])
    return
  }

  const selection = resolveSelectedDomains({
    argv: process.argv,
    profileDomains: MACHINE_PROFILES[requested],
  })

  if ('errors' in selection) {
    fail(selection.errors)
    return
  }

  const parsed = await loadMcpManifest(instanceDir)
  const security = await loadSecurityManifest(instanceDir)

  if (!parsed.ok || !security.ok) {
    fail([
      ...(parsed.ok ? [] : parsed.errors),
      ...(security.ok ? [] : security.errors),
    ])
    return
  }

  const paths = resolveTargetPaths(home, process.env)
  const claudeSettingsPaths = resolveClaudeSettingsPaths(home, process.env)
  const owned = toOwnedByTarget(await readOwned(resolveOwnedPath(home)))

  const mcp = await applySelectedMcp({
    selected: selection.domains.includes('mcp'),
    owned,
    run: async () =>
      preview({ manifest: parsed.manifest, paths, owned, env: process.env }),
  })
  const securityChanges = planClaudeSettings(
    security.manifest.claude,
    await readClaudeSettings(claudeSettingsPaths),
  )
  const capabilityTargets = resolveCapabilityTargets()
  const capabilityPlans = await Promise.all(
    capabilityTargets.map(async (target) => ({
      target,
      changes: await planCapabilityLinks(target),
    })),
  )
  const capabilityChanges = capabilityPlans.flatMap(({ target, changes }) =>
    changes.map((change) => ({ ...change, id: target.id })),
  )
  const plugins = await runPluginsDiff({
    parsed: selection.domains.includes('plugins')
      ? await loadPluginsManifest(instanceDir)
      : undefined,
    paths: resolvePluginsPaths(home, process.env),
  })

  const servicesPaths = resolveServicesPaths({
    home,
    platform: process.platform,
  })
  const services = toServicesDomainResult({
    parsed: await loadServicesManifest(instanceDir),
    platform: servicesPaths.platform,
    state: await readServices(servicesPaths),
  })

  const report = toRunReport({
    runId: 'diff',
    profile: requested,
    domains: selectProfileDomains({
      profile: requested,
      domains: (
        [
          toMcpDomainResult(mcp),
          {
            domain: 'security',
            status: securityChanges.length === 0 ? 'converged' : 'changed',
            changes: securityChanges.length,
            messages: securityChanges.map(
              (change) => `update ${change.key} on ${change.profile}`,
            ),
          },
          toCapabilitiesDomainResult({
            missing: await collectMissingTargetSources(capabilityTargets),
            changes: capabilityChanges.length,
            messages: capabilityChanges.map(
              (change) =>
                `${change.operation} ${change.target} for ${change.id}`,
            ),
          }),
          plugins,
          services,
        ] satisfies DomainResult[]
      ).filter(({ domain }) => selection.domains.includes(domain)),
    }),
  })

  printRunReport(report, asJson)
}
