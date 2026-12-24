import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { resolveLibraryDir } from '../lib/library/cli/resolveLibraryDir'
import { flagValue } from '../lib/machine/cli/flagValue'
import { createSkillSourceSnapshot } from '../lib/skill-sources/createSkillSourceSnapshot'
import { findStaleSkillSourcePin } from '../lib/skill-sources/findStaleSkillSourcePin'
import { parseSkillSourceManifest } from '../lib/skill-sources/parseSkillSourceManifest'
import { planSkillSourceApply } from '../lib/skill-sources/planSkillSourceApply'
import { planSkillSourceInstall } from '../lib/skill-sources/planSkillSourceInstall'
import { reinstallSkillSource } from '../lib/skill-sources/reinstallSkillSource'
import { resolveSkillSourceManifestPath } from '../lib/skill-sources/resolveSkillSourceManifestPath'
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
  const flag = flagValue(process.argv, '--library')
  const libraryDir = resolveLibraryDir({
    ...(flag === undefined ? {} : { flag }),
    env: process.env,
    home: homedir(),
  })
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

  const skillkit = spawnSync('skillkit', ['--version'])
  if (skillkit.status !== 0) {
    console.error(
      'skillkit does not run from this PATH. Install it first; nothing was changed.',
    )
    process.exitCode = 1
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
    try {
      await reinstallSkillSource({
        source,
        applyArgs: plan.applyArgs,
        installedSkillsDir,
        libraryDir,
        backupDir: join(snapshot.snapshotDir, 'installed'),
      })
    } catch (error) {
      console.error(
        `${plan.id}: installation failed: ${(error as Error).message}\nIts installed skills were put back; snapshot retained at ${snapshot.snapshotDir}`,
      )
      process.exitCode = 1
      return
    }
  }
  console.log(
    JSON.stringify(
      { mode: 'applied', snapshotDir: snapshot.snapshotDir, plans },
      null,
      2,
    ),
  )
}
