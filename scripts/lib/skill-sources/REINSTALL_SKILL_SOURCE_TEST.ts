import assert from 'node:assert/strict'
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { backUpInstalledSkills } from './backUpInstalledSkills'
import { restoreInstalledSkills } from './restoreInstalledSkills'

void test('installed skills are copied to the backup and come back as they were', async () => {
  const root = await mkdtemp(join(tmpdir(), 'skill-source-backup-'))
  const installedSkillsDir = join(root, 'installed')
  const backupDir = join(root, 'backup')
  const skillFile = join(installedSkillsDir, 'better-ui', 'SKILL.md')
  await mkdir(join(installedSkillsDir, 'better-ui'), { recursive: true })
  await writeFile(skillFile, 'old\n')

  const backedUp = await backUpInstalledSkills(
    ['better-ui', 'absent'],
    installedSkillsDir,
    backupDir,
  )
  assert.deepEqual(backedUp, ['better-ui'])
  assert.equal(await readFile(skillFile, 'utf8'), 'old\n')

  await writeFile(skillFile, 'half installed\n')
  await writeFile(join(installedSkillsDir, 'better-ui', 'extra.md'), '')
  await restoreInstalledSkills(backedUp, installedSkillsDir, backupDir)

  assert.equal(await readFile(skillFile, 'utf8'), 'old\n')
  await assert.rejects(
    access(join(installedSkillsDir, 'better-ui', 'extra.md')),
  )
})
