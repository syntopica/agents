import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { describeSkillSourceDiffStat } from './describeSkillSourceDiffStat'

void test('a repin is described by its diff, or fails when git cannot show it', () => {
  const remoteBase = mkdtempSync(join(tmpdir(), 'skill-source-remote-'))
  const repository = join(remoteBase, 'owner', 'skills.git')
  mkdirSync(repository, { recursive: true })
  // A git hook exports these, and git would then commit into the repository
  // whose hook runs the tests instead of the temporary one.
  const env = {
    ...process.env,
    GIT_DIR: undefined,
    GIT_INDEX_FILE: undefined,
    GIT_WORK_TREE: undefined,
  }
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args],
      { cwd: repository, encoding: 'utf8', env },
    ).trim()
  const commit = (content: string) => {
    writeFileSync(join(repository, 'SKILL.md'), content)
    git('add', 'SKILL.md')
    git('-c', 'commit.gpgsign=false', 'commit', '-qm', content)
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q')
  const fromCommit = commit('one')
  const repin = {
    id: 'skills',
    source: 'owner/skills',
    fromCommit,
    toCommit: commit('two'),
  }

  assert.match(
    describeSkillSourceDiffStat(repin, remoteBase),
    /^skills: .*\/compare\/.*\n SKILL\.md \| 2 \+-/,
  )
  assert.throws(
    () =>
      describeSkillSourceDiffStat(
        { ...repin, toCommit: '0'.repeat(40) },
        remoteBase,
      ),
    /skills: cannot show what changed/,
  )
  assert.throws(
    () =>
      describeSkillSourceDiffStat(
        { ...repin, source: 'owner/gone' },
        remoteBase,
      ),
    /skills: cannot show what changed/,
  )
})
