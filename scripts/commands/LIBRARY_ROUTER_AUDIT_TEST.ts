import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { LANE_SKILLS } from '../lib/library/learning/constants/LANE_SKILLS'
import { createLoopHome } from './fixtures/createLoopHome'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('library:router-audit finds linked and plugin skills, and probes the prompts when one is missing', async () => {
  const home = await createLoopHome({ docs: ['brp-docs'] })
  const learning = join(home, 'trial')
  const audit = (target: string) => {
    const { status, stdout } = runCommandInHome(
      home,
      'run-library-router-audit.ts',
      '--learning',
      learning,
      '--expectations',
      join(learning, 'expectations.json'),
      '--target',
      target,
    )
    return { status, stdout }
  }
  const plugin = async (root: string) => {
    for (const skill of [
      'brainstorming',
      'systematic-debugging',
      'writing-plans',
    ]) {
      await mkdir(join(root, 'skills', skill), { recursive: true })
      await writeFile(join(root, 'skills', skill, 'SKILL.md'), '---\n---\n')
    }
  }
  const linked = Object.values(LANE_SKILLS)
    .flatMap((skills) => (skills === 'policy-only' ? [] : skills))
    .filter((skill) => !skill.startsWith('superpowers:'))
  // One skill is linked under its bundle, one as `bundle:skill`.
  const names = [
    ...linked.filter((skill) => !['brp', 'tadu-work'].includes(skill)),
    'core/brp',
    'tadu:tadu-work',
  ]
  for (const root of ['.agents/skills', '.claude/skills'])
    for (const name of names) {
      await mkdir(join(home, root, name), { recursive: true })
      await writeFile(join(home, root, name, 'SKILL.md'), '---\n---\n')
    }
  await mkdir(learning)
  await writeFile(join(learning, 'trigger-phrases.json'), '{}')
  await writeFile(
    join(learning, 'expectations.json'),
    JSON.stringify({
      version: 1,
      phraseCount: 1,
      sourceAssociationCount: 1,
      expectations: [
        {
          phrase: 'write the README for this repository',
          sourceSkills: ['brp-docs'],
          expectedLane: 'docs',
          reason: 'Docs work.',
        },
      ],
    }),
  )

  for (const target of ['claude', 'codex']) {
    const { status, stdout } = audit(target)
    assert.equal(status, 1, stdout)
    assert.match(stdout, /fired the right lane: 1/u)
    assert.match(stdout, /cannot load: 3\n/u)
    assert.match(
      stdout,
      new RegExp(
        `debug: superpowers:systematic-debugging is unreachable for ${target}`,
        'u',
      ),
    )
    assert.match(
      await readFile(join(learning, 'router-audit.json'), 'utf8'),
      /"verdict": "correct-lane"/u,
    )
  }

  await plugin(join(home, 'installed'))
  await mkdir(join(home, '.claude', 'plugins'), { recursive: true })
  await writeFile(
    join(home, '.claude', 'plugins', 'installed_plugins.json'),
    JSON.stringify({
      version: 2,
      plugins: {
        'superpowers@market': [
          {
            scope: 'user',
            version: '1',
            installPath: join(home, 'installed'),
          },
        ],
      },
    }),
  )
  await plugin(join(home, '.codex/plugins/cache/market/superpowers/1.0.0'))
  await mkdir(join(home, '.codex'), { recursive: true })
  const enable = async (enabled: boolean) => {
    await writeFile(
      join(home, '.claude', 'settings.json'),
      JSON.stringify({ enabledPlugins: { 'superpowers@market': enabled } }),
    )
    await writeFile(
      join(home, '.codex', 'config.toml'),
      `[plugins."superpowers@market"]\nenabled = ${String(enabled)}\n`,
    )
  }

  await enable(true)
  for (const target of ['claude', 'codex']) {
    const { status, stdout } = audit(target)
    assert.equal(status, 0, stdout)
  }

  await enable(false)
  for (const target of ['claude', 'codex'])
    assert.match(audit(target).stdout, /cannot load: 3\n/u)
})
