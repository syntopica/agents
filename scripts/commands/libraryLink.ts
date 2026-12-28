import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { readCurationManifest } from '../lib/library/cli/readCurationManifest'
import { resolveLibraryDir } from '../lib/library/cli/resolveLibraryDir'
import { compileLibraryTarget } from '../lib/library/compileLibraryTarget'
import { LIBRARY_LINK_FLAGS } from '../lib/library/constants/LIBRARY_LINK_FLAGS'
import { findLinkCollisions } from '../lib/library/findLinkCollisions'
import { formatLinkReport } from '../lib/library/formatters/formatLinkReport'
import { installPlannedLinks } from '../lib/library/installPlannedLinks'
import { isInstalledUnderAlias } from '../lib/library/isInstalledUnderAlias'
import { isSkillTarget } from '../lib/library/isSkillTarget'
import { planLibraryLinks } from '../lib/library/planLibraryLinks'
import { pruneCompiledInstalls } from '../lib/library/pruneCompiledInstalls'
import { pruneParkedLinks } from '../lib/library/pruneParkedLinks'
import { resolveLinkDir } from '../lib/library/resolveLinkDir'
import { selectFannedOutSkills } from '../lib/library/selectors/selectFannedOutSkills'
import { toCompiledLink } from '../lib/library/toCompiledLink'
import { assertKnownFlags } from '../lib/machine/cli/assertKnownFlags'
import { flagValue } from '../lib/machine/cli/flagValue'

export const main = async () => {
  // An unrecognised flag such as --help must never fall through to a real link run.
  assertKnownFlags(process.argv, LIBRARY_LINK_FLAGS)

  const home = homedir()
  const asJson = process.argv.includes('--json')
  const dryRun = process.argv.includes('--dry-run')
  const target = flagValue(process.argv, '--target') ?? 'claude'
  const flag = flagValue(process.argv, '--library')

  // Absolute: links hold paths into it.
  const libraryDir = resolve(
    resolveLibraryDir({
      ...(flag === undefined ? {} : { flag }),
      env: process.env,
      home,
    }),
  )

  if (!isSkillTarget(target)) {
    console.error(`unsupported skill target: ${target}`)
    process.exitCode = 1
    return
  }

  const parsed = await readCurationManifest(libraryDir)

  if (!parsed.ok) {
    console.error(parsed.errors.join('\n'))
    process.exitCode = 1
    return
  }

  const linkDir = resolveLinkDir({
    into: flagValue(process.argv, '--into'),
    target,
    home,
  })

  if (linkDir === undefined) {
    console.error(
      `--into is required for target ${target}; only claude has a default destination`,
    )
    process.exitCode = 1
    return
  }

  const { manifest } = parsed
  const skillsRoot = join(libraryDir, 'skills')
  const outputRoot = join(libraryDir, 'compiled', target, 'skills')
  const fannedOut = selectFannedOutSkills(manifest, target)
  const underAlias = await Promise.all(
    fannedOut.map(
      async (entryKey) =>
        target === 'claude' &&
        isInstalledUnderAlias(manifest.entries[entryKey], target, linkDir),
    ),
  )
  const { links: planned, missing } = await planLibraryLinks(
    manifest,
    skillsRoot,
    target,
    fannedOut.filter((_, index) => underAlias[index] !== true),
  )
  const links =
    target === 'claude'
      ? planned
      : planned.map((link) => toCompiledLink(link, outputRoot, target))

  const collisions = findLinkCollisions(links)
  if (collisions.length > 0) {
    console.error(collisions.join('\n'))
    process.exitCode = 1
    return
  }

  if (target !== 'claude') {
    const errors = await compileLibraryTarget({
      planned,
      outputRoot,
      target,
      dryRun,
    })
    if (errors.length > 0) {
      console.error(errors.join('\n'))
      process.exitCode = 1
      return
    }
  }

  const pruned =
    target === 'claude'
      ? await pruneParkedLinks({
          manifest,
          target,
          skillsRoot,
          linkDir,
          keep: links.map((link) => link.target),
          dryRun,
        })
      : await pruneCompiledInstalls({
          manifest,
          target,
          outputRoot,
          linkDir,
          names: links.map((link) => link.name),
          incomplete: missing.length > 0,
          dryRun,
        })
  for (const name of pruned) {
    console.error(`${dryRun ? 'would remove' : 'removed'} parked skill ${name}`)
  }

  const installed = await installPlannedLinks({
    links,
    linkDir,
    libraryDir,
    target,
    dryRun,
  })

  console.log(
    formatLinkReport(
      {
        target,
        planned: links.length + missing.length,
        linked: installed.created.length,
        created: installed.created,
        missing,
        foreign: installed.foreign,
      },
      asJson,
    ),
  )
}
