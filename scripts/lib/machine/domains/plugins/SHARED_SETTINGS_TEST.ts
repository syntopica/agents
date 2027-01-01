import assert from 'node:assert/strict'
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import test from 'node:test'
import { createRecordingRunner } from '../../exec/fixtures/createRecordingRunner'
import { createEnabledManifest } from './fixtures/createEnabledManifest'
import { createPluginsHomeFiles } from './fixtures/createPluginsHomeFiles'
import { createPluginsManifest } from './fixtures/createPluginsManifest'
import { createPluginsPaths } from './fixtures/createPluginsPaths'
import { createTempPluginsHome } from './fixtures/createTempPluginsHome'
import { runPluginsApply } from './runPluginsApply'
import { runPluginsDiff } from './runPluginsDiff'

void test('linked profiles converge once and independent settings keep separate operations', async (t) => {
  const home = await createTempPluginsHome(createPluginsHomeFiles())
  t.after(() => rm(home, { recursive: true, force: true }))
  const paths = createPluginsPaths(home)
  const primary = paths.settings['claude-personal']
  const secondary = paths.settings['claude-secondary']
  await mkdir(dirname(secondary))
  await symlink(primary, secondary)
  const parsed = { ok: true as const, manifest: createPluginsManifest() }
  const { calls, run } = createRecordingRunner()
  const input = { parsed, paths, run, prune: false }
  const conflict = await runPluginsApply({
    ...input,
    parsed: createEnabledManifest(),
  })
  assert.equal(conflict.status, 'failed')
  assert.match(conflict.messages.join(' '), /alpha@official.*shared/u)
  assert.equal(calls.length, 0)
  const failure = createRecordingRunner(['disable'])
  assert.equal(
    (await runPluginsApply({ ...input, run: failure.run })).status,
    'failed',
  )
  assert.equal(failure.calls.length, 1)
  assert.equal((await runPluginsDiff(input)).changes, 1)
  const first = await runPluginsApply({
    ...input,
    run: async (argv, env) => {
      const result = await run(argv, env)
      await writeFile(
        primary,
        JSON.stringify({ enabledPlugins: { 'alpha@official': false } }),
      )
      return result
    },
  })
  assert.equal(first.status, 'changed')
  assert.equal((await runPluginsApply(input)).status, 'converged')
  assert.equal(calls.length, 1)
  assert.equal(calls.at(0)?.argv[2], 'disable')
  assert.deepEqual(calls.at(0)?.env, { CLAUDE_CONFIG_DIR: undefined })
  const enable = {
    ...input,
    parsed: {
      ok: true as const,
      manifest: createPluginsManifest({
        plugins: [
          {
            id: 'alpha@official',
            version: '1.0.0',
            enabled: { 'claude-personal': true, 'claude-secondary': true },
          },
        ],
      }),
    },
  }
  assert.equal((await runPluginsDiff(enable)).changes, 1)
  await writeFile(paths.installed, JSON.stringify({ version: 2, plugins: {} }))
  const install = await runPluginsDiff(enable)
  assert.deepEqual(install.messages, ['install alpha@official (1.0.0)'])
  assert.equal((await runPluginsDiff(input)).changes, 2)
  await writeFile(
    paths.installed,
    createPluginsHomeFiles()['.claude/plugins/installed_plugins.json'] ?? '',
  )
  await rm(secondary)
  const enabled = JSON.stringify({ enabledPlugins: { 'alpha@official': true } })
  await writeFile(primary, enabled)
  await writeFile(secondary, enabled)
  assert.equal((await runPluginsDiff(input)).changes, 2)
})
