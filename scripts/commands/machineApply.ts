import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../constants/ROOT'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { MACHINE_APPLY_FLAGS } from '../lib/machine/cli/constants/MACHINE_APPLY_FLAGS'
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
import { resolveRunsDir } from '../lib/machine/cli/resolveRunsDir'
import { resolveSelectedDomains } from '../lib/machine/cli/resolveSelectedDomains'
import { resolveServicesPaths } from '../lib/machine/cli/resolveServicesPaths'
import { resolveTargetPaths } from '../lib/machine/cli/resolveTargetPaths'
import { toOwnedByTarget } from '../lib/machine/cli/toOwnedByTarget'
import { applySelectedCapabilityLinks } from '../lib/machine/domains/capabilities/applySelectedCapabilityLinks'
import { collectMissingTargetSources } from '../lib/machine/domains/capabilities/collectMissingTargetSources'
import { planCapabilityLinks } from '../lib/machine/domains/capabilities/planCapabilityLinks'
import { toCapabilitiesDomainResult } from '../lib/machine/domains/capabilities/toCapabilitiesDomainResult'
import { toCapabilityMessages } from '../lib/machine/domains/capabilities/toCapabilityMessages'
import { toCapabilityOwned } from '../lib/machine/domains/capabilities/toCapabilityOwned'
import { apply } from '../lib/machine/domains/mcp/apply'
import { applySelectedMcp } from '../lib/machine/domains/mcp/applySelectedMcp'
import { toMcpDomainResult } from '../lib/machine/domains/mcp/toMcpDomainResult'
import { runPluginsApply } from '../lib/machine/domains/plugins/runPluginsApply'
import { applySelectedClaudeSettings } from '../lib/machine/domains/security/applySelectedClaudeSettings'
import { planClaudeSettings } from '../lib/machine/domains/security/planClaudeSettings'
import { readClaudeSettings } from '../lib/machine/domains/security/readClaudeSettings'
import { writeClaudeSettings } from '../lib/machine/domains/security/writeClaudeSettings'
import { resolveDeclaredUnitPaths } from '../lib/machine/domains/services/resolveDeclaredUnitPaths'
import { runServicesApply } from '../lib/machine/domains/services/runServicesApply'
import { runCommand } from '../lib/machine/exec/runCommand'
import { resolveInstanceDir } from '../lib/machine/instance/resolveInstanceDir'
import { readOwned } from '../lib/machine/ownership/readOwned'
import { writeOwned } from '../lib/machine/ownership/writeOwned'
import { isMachineProfile } from '../lib/machine/profiles/isMachineProfile'
import { MACHINE_PROFILES } from '../lib/machine/profiles/MACHINE_PROFILES'
import { selectProfileDomains } from '../lib/machine/profiles/selectors/selectProfileDomains'
import { printRunReport } from '../lib/machine/report/printRunReport'
import { toFailedRunReport } from '../lib/machine/report/toFailedRunReport'
import { toRunReport } from '../lib/machine/report/toRunReport'
import { createRunId } from '../lib/machine/runs/createRunId'
import { createSnapshot } from '../lib/machine/runs/createSnapshot'
import { pruneRuns } from '../lib/machine/runs/pruneRuns'
import { resolveLinkedFiles } from '../lib/machine/runs/resolveLinkedFiles'
import type { DomainResult } from '../lib/machine/types/DomainResult'

export const main = async () => {
  if (process.argv.slice(2).some((arg) => arg === '--help' || arg === '-h')) {
    console.log(machinePlanHelp('apply'))
    return
  }
  // Reject unknown flags before creating any snapshot or writing settings.
  assertKnownFlags(process.argv, MACHINE_APPLY_FLAGS)

  const home = homedir()
  const asJson = process.argv.includes('--json')
  const flag = flagValue(process.argv, '--instance')

  const instanceDir = resolveInstanceDir({
    ...(flag === undefined ? {} : { flag }),
    env: process.env,
    root: ROOT,
  })

  const requested = flagValue(process.argv, '--profile') ?? 'full'

  if (!isMachineProfile(requested)) {
    const report = toFailedRunReport({
      runId: 'apply',
      profile: requested,
      messages: [`unknown profile ${requested}; expected full or lite`],
    })
    printRunReport(report, asJson)
    return
  }

  const profileDomains: readonly string[] = MACHINE_PROFILES[requested]
  const selection = resolveSelectedDomains({
    argv: process.argv,
    profileDomains,
  })

  if ('errors' in selection) {
    printRunReport(
      toFailedRunReport({
        runId: 'apply',
        profile: requested,
        messages: selection.errors,
      }),
      asJson,
    )
    return
  }

  const selected = selection.domains
  const parsed = await loadMcpManifest(instanceDir)
  const security = await loadSecurityManifest(instanceDir)

  if (!parsed.ok || !security.ok) {
    const report = toFailedRunReport({
      runId: 'apply',
      profile: requested,
      messages: [
        ...(parsed.ok ? [] : parsed.errors),
        ...(security.ok ? [] : security.errors),
      ],
    })
    printRunReport(report, asJson)
    return
  }

  const paths = resolveTargetPaths(home, process.env)
  const claudeSettingsPaths = resolveClaudeSettingsPaths(home, process.env)
  const ownedPath = resolveOwnedPath(home)
  const ownedRecord = await readOwned(ownedPath)
  const capabilityTargets = resolveCapabilityTargets()
  const missingSources = await collectMissingTargetSources(capabilityTargets)
  const linksCapabilities =
    selected.includes('capabilities') && missingSources.length === 0
  const capabilityPlans = await Promise.all(
    capabilityTargets.map(async (target) => ({
      target,
      changes: await planCapabilityLinks(target),
    })),
  )
  const capabilitySnapshotPaths = [
    ...new Set(
      capabilityPlans.flatMap(({ changes }) =>
        changes.map(({ target }) => target),
      ),
    ),
  ]

  const pluginsPaths = resolvePluginsPaths(home, process.env)
  const pluginsManifest = selected.includes('plugins')
    ? await loadPluginsManifest(instanceDir)
    : undefined

  const servicesPaths = resolveServicesPaths({
    home,
    platform: process.platform,
  })
  const servicesManifest = selected.includes('services')
    ? await loadServicesManifest(instanceDir)
    : undefined
  const servicesUnitPaths = resolveDeclaredUnitPaths({
    parsed: servicesManifest,
    paths: servicesPaths,
  })

  const runId = createRunId(new Date(), Math.random)
  const runsDir = resolveRunsDir(home)
  const runDir = join(runsDir, runId)
  const configPaths = [
    ...Object.values(paths),
    claudeSettingsPaths['claude-personal'],
    claudeSettingsPaths['claude-secondary'],
    ownedPath,
  ]
  await createSnapshot({
    runDir,
    files: [
      ...configPaths,
      ...(await resolveLinkedFiles(configPaths)),
      ...capabilitySnapshotPaths,
      ...(pluginsManifest === undefined
        ? []
        : [pluginsPaths.installed, pluginsPaths.marketplaces]),
      ...servicesUnitPaths,
    ],
  })

  const securityChanges = planClaudeSettings(
    security.manifest.claude,
    await readClaudeSettings(claudeSettingsPaths),
  )

  // A domain this run does not converge keeps the ownership it already had:
  // rewriting it from an empty apply would disown servers and links that are
  // still installed.
  const mcpOwned = toOwnedByTarget(ownedRecord)
  const result = await applySelectedMcp({
    selected: selected.includes('mcp'),
    owned: mcpOwned,
    run: async () =>
      apply({
        manifest: parsed.manifest,
        paths,
        owned: mcpOwned,
        env: process.env,
      }),
  })
  // On record before the next domain runs: an error there must not disown the
  // servers just written.
  const recorded = { ...ownedRecord, mcp: result.owned }
  await writeOwned(ownedPath, recorded)

  const securityOwned = await applySelectedClaudeSettings({
    selected: selected.includes('security'),
    owned: ownedRecord,
    run: async () =>
      writeClaudeSettings({
        paths: claudeSettingsPaths,
        policy: security.manifest.claude,
      }),
  })
  const capabilityResults = await applySelectedCapabilityLinks({
    targets: capabilityTargets,
    selected: linksCapabilities,
  })
  const capabilityOwned = linksCapabilities
    ? toCapabilityOwned(capabilityResults)
    : (ownedRecord.capabilities ?? {})

  const pluginsDomain = await runPluginsApply({
    parsed: pluginsManifest,
    paths: pluginsPaths,
    prune: process.argv.includes('--prune-cache'),
    run: runCommand,
  })
  const servicesDomain = await runServicesApply({
    parsed: servicesManifest,
    paths: servicesPaths,
    uid: process.getuid?.() ?? 0,
    run: runCommand,
  })

  await writeOwned(ownedPath, {
    ...recorded,
    security: securityOwned,
    capabilities: capabilityOwned,
  })
  await fs.writeFile(join(runDir, 'complete'), '')
  await pruneRuns(runsDir)

  const capabilityChanges = capabilityPlans.reduce(
    (total, capabilityPlan) => total + capabilityPlan.changes.length,
    0,
  )

  const report = toRunReport({
    runId,
    profile: requested,
    domains: selectProfileDomains({
      profile: requested,
      domains: (
        [
          toMcpDomainResult(result),
          {
            domain: 'security',
            status: securityChanges.length === 0 ? 'converged' : 'changed',
            changes: securityChanges.length,
            messages: securityChanges.map(
              (change) => `updated ${change.key} on ${change.profile}`,
            ),
          },
          toCapabilitiesDomainResult({
            missing: missingSources,
            changes: capabilityChanges,
            messages: toCapabilityMessages(capabilityResults),
          }),
          pluginsDomain,
          servicesDomain,
        ] satisfies DomainResult[]
      ).filter((domain) => selected.includes(domain.domain)),
    }),
  })

  printRunReport(report, asJson)
}
