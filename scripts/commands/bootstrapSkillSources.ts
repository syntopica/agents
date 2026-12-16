import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { flagValue } from '../lib/machine/cli/flagValue'
import { createSkillSourceSnapshot } from '../lib/skill-sources/createSkillSourceSnapshot'
import { findStaleSkillSourcePin } from '../lib/skill-sources/findStaleSkillSourcePin'
import { importInstalledSkillSource } from '../lib/skill-sources/importInstalledSkillSource'
import { parseSkillSourceManifest } from '../lib/skill-sources/parseSkillSourceManifest'
import { planSkillSourceApply } from '../lib/skill-sources/planSkillSourceApply'
import { planSkillSourceInstall } from '../lib/skill-sources/planSkillSourceInstall'
import { resolveSkillSourceManifestPath } from '../lib/skill-sources/resolveSkillSourceManifestPath'
import { retireInstalledSkills } from '../lib/skill-sources/retireInstalledSkills'
import { runSkillSourceRefresh } from '../lib/skill-sources/runSkillSourceRefresh'

export const main = async () => {
  const apply = process.argv.includes('--apply')
  const manifestPath = resolveSkillSourceManifestPath(
    process.argv,
    process.env,
    process.cwd(),
  )
  if (
    process.argv.includes('--refresh') &&
    !(await runSkillSourceRefresh(manifestPath))
  ) {
    process.exitCode = 1
    return
  }
  const libraryDir =
    flagValue(process.argv, '--library') ?? join(homedir(), '.agents')
  const parsed = parseSkillSourceManifest(
    JSON.parse(await readFile(manifestPath, 'utf8')) as unknown,
  )
  if (!parsed.ok) {
    console.error(parsed.errors.join('\n'))
    process.exitCode = 1
    return
  }

  const plans = parsed.manifest.sources.map((source) => ({
    id: source.id,
    source: source.source,
    resolvedCommit: source.resolvedCommit,
    args: planSkillSourceInstall(source),
    applyArgs: planSkillSourceApply(source),
    securityExceptions: source.securityExceptions ?? [],
  }))
  if (!apply) {
    console.log(JSON.stringify({ mode: 'dry-run', plans }, null, 2))
    return
  }

  const stalePin = findStaleSkillSourcePin(parsed.manifest.sources)
  if (stalePin !== undefined) {
    console.error(stalePin)
    process.exitCode = 1
    return
  }

  const runId = new Date().toISOString().replace(/[:.]/g, '-')
  const snapshot = await createSkillSourceSnapshot(
    libraryDir,
    parsed.manifest,
    runId,
  )
  const installedSkillsDir = join(homedir(), '.claude', 'skills')
  for (const [index, plan] of plans.entries()) {
    const source = parsed.manifest.sources.at(index)
    if (source === undefined)
      throw new Error(`${plan.id}: source plan index is inconsistent`)
    await retireInstalledSkills(
      source.skills,
      installedSkillsDir,
      join(snapshot.snapshotDir, 'installed'),
    )
    const result = spawnSync('skillkit', plan.applyArgs, {
      encoding: 'utf8',
      stdio: 'pipe',
    })
    if (result.stdout.trim() !== '') console.log(result.stdout.trim())
    if (result.status !== 0) {
      if (result.stderr.trim() !== '') console.error(result.stderr.trim())
      console.error(
        `${plan.id}: installation failed; snapshot retained at ${snapshot.snapshotDir}`,
      )
      process.exitCode = 1
      return
    }
    await importInstalledSkillSource(source, installedSkillsDir, libraryDir)
  }
  console.log(
    JSON.stringify(
      { mode: 'applied', snapshotDir: snapshot.snapshotDir, plans },
      null,
      2,
    ),
  )
}
