import assert from 'node:assert/strict'
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createSkillSourceHome } from './fixtures/createSkillSourceHome'
import { installFakeTool } from './fixtures/installFakeTool'
import { runCommandWithEnv } from './fixtures/runCommandWithEnv'

void test('--apply changes nothing when skillkit is not installed', async () => {
  const { env, library, manifest, skillFile } = await createSkillSourceHome()

  const { status, stderr } = runCommandWithEnv(
    env,
    'run-bootstrap-skill-sources.ts',
    '--manifest',
    manifest,
    '--apply',
  )

  assert.equal(status, 1)
  assert.match(stderr, /skillkit does not run/)
  assert.equal(await readFile(skillFile, 'utf8'), 'installed\n')
  await assert.rejects(access(library))
})

void test('a failed install puts the installed skills back', async () => {
  const { env, home, manifest, skillFile } = await createSkillSourceHome()
  await installFakeTool(
    join(home, 'bin', 'skillkit'),
    '[ "$1" = --version ] && exit 0\necho "scan failed" >&2\nexit 3',
  )

  const { status, stderr } = runCommandWithEnv(
    env,
    'run-bootstrap-skill-sources.ts',
    '--manifest',
    manifest,
    '--apply',
  )

  assert.equal(status, 1)
  assert.match(stderr, /ui: installation failed: .*3: scan failed/)
  assert.equal(await readFile(skillFile, 'utf8'), 'installed\n')
})

void test('--apply installs into AGENTS_LIBRARY_DIR and nowhere else', async () => {
  const { env, home, library, manifest } = await createSkillSourceHome()
  await installFakeTool(
    join(home, 'bin', 'skillkit'),
    [
      '[ "$1" = --version ] && exit 0',
      'mkdir "$HOME/.claude/skills/better-ui" || exit 4',
      'echo fresh > "$HOME/.claude/skills/better-ui/SKILL.md"',
    ].join('\n'),
  )

  const { status, stderr } = runCommandWithEnv(
    env,
    'run-bootstrap-skill-sources.ts',
    '--manifest',
    manifest,
    '--apply',
  )

  assert.equal(status, 0, stderr)
  const [imported] = await readdir(join(library, 'skills'))
  assert.equal(
    await readFile(
      join(library, 'skills', String(imported), 'SKILL.md'),
      'utf8',
    ),
    'fresh\n',
  )
  await assert.rejects(access(join(home, '.agents')))
})
