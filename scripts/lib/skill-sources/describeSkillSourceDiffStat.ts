import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { SkillSourceRepin } from './types/SkillSourceRepin'

/**
 * Renders what a repin pulls in: the compare URL and `git diff --stat`
 * between the two commits, read from a blobless bare clone in a temporary
 * directory. It throws when git cannot show the change, since nobody could
 * then review it.
 */
export const describeSkillSourceDiffStat = (
  repin: SkillSourceRepin,
  remoteBase = 'https://github.com',
): string => {
  const remote = `${remoteBase}/${repin.source}`
  const range = [repin.fromCommit, repin.toCommit]
  const cloneDir = mkdtempSync(join(tmpdir(), 'skill-source-diff-'))
  try {
    const [, stat] = [
      [
        'clone',
        '--quiet',
        '--bare',
        '--filter=blob:none',
        `${remote}.git`,
        cloneDir,
      ],
      ['--git-dir', cloneDir, 'diff', '--stat', ...range],
    ].map((args) => {
      const result = spawnSync('git', args, { encoding: 'utf8', stdio: 'pipe' })
      if (result.status !== 0)
        throw new Error(
          `${repin.id}: cannot show what changed: ${result.stderr.trim()}`,
        )
      return result.stdout.trimEnd()
    })
    return `${repin.id}: ${remote}/compare/${range.join('...')}\n${stat ?? ''}`
  } finally {
    rmSync(cloneDir, { recursive: true, force: true })
  }
}
