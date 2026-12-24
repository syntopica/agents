import assert from 'node:assert/strict'
import { access, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { createRecordingRunner } from '../../exec/fixtures/createRecordingRunner'
import { createEnabledManifest } from './fixtures/createEnabledManifest'
import { createPluginsHomeFiles } from './fixtures/createPluginsHomeFiles'
import { createPluginsPaths } from './fixtures/createPluginsPaths'
import { createTempPluginsHome } from './fixtures/createTempPluginsHome'
import { runPluginsApply } from './runPluginsApply'
import { runPluginsDiff } from './runPluginsDiff'

void test('an absent manifest skips the domain instead of failing the run', async () => {
  const result = await runPluginsDiff({
    parsed: undefined,
    paths: createPluginsPaths('/nonexistent'),
  })

  assert.equal(result.status, 'skipped')
  assert.equal(result.changes, 0)
})

void test('an invalid manifest fails the domain and carries its errors', async () => {
  const result = await runPluginsDiff({
    parsed: { ok: false, errors: ['manifest.version must be 1'] },
    paths: createPluginsPaths('/nonexistent'),
  })

  assert.equal(result.status, 'failed')
  assert.deepEqual(result.messages, ['manifest.version must be 1'])
})

void test('a converged machine reports converged in the diff and the apply', async () => {
  const paths = createPluginsPaths(
    await createTempPluginsHome(createPluginsHomeFiles()),
  )
  const { calls, run } = createRecordingRunner()
  const parsed = createEnabledManifest()

  assert.equal((await runPluginsDiff({ parsed, paths })).status, 'converged')
  assert.equal(
    (await runPluginsApply({ parsed, paths, prune: false, run })).status,
    'converged',
  )
  assert.deepEqual(calls, [])
})

void test('a version drift is not converged in the diff nor in the apply', async () => {
  const paths = createPluginsPaths(
    await createTempPluginsHome(createPluginsHomeFiles()),
  )
  const { run } = createRecordingRunner()
  const parsed = createEnabledManifest('2.0.0')

  const diff = await runPluginsDiff({ parsed, paths })
  const applied = await runPluginsApply({ parsed, paths, prune: false, run })

  assert.equal(diff.status, 'changed')
  assert.deepEqual(diff.messages, ['pin alpha@official (1.0.0 -> 2.0.0)'])
  assert.equal(applied.status, 'changed')
  assert.deepEqual(applied.messages, [
    'manual: pin alpha@official (1.0.0 -> 2.0.0)',
  ])
})

void test('plugin state that cannot be read fails the domain and runs nothing', async () => {
  for (const file of ['known_marketplaces.json', 'installed_plugins.json']) {
    const home = await createTempPluginsHome(
      createPluginsHomeFiles({ [`.claude/plugins/${file}`]: '{ "official": ' }),
    )
    const paths = createPluginsPaths(home)
    const { calls, run } = createRecordingRunner()
    const parsed = createEnabledManifest()

    const diff = await runPluginsDiff({ parsed, paths })
    const applied = await runPluginsApply({ parsed, paths, prune: true, run })

    assert.equal(diff.status, 'failed')
    assert.equal(applied.status, 'failed')
    assert.match(applied.messages.join('\n'), new RegExp(file, 'u'))
    assert.deepEqual(calls, [])
    await access(join(paths.cache, 'official', 'alpha', '1.0.0'))
  }
})

void test('the cache is not pruned without a list of known marketplaces', async () => {
  const paths = createPluginsPaths(
    await createTempPluginsHome(
      createPluginsHomeFiles({ '.claude/plugins/known_marketplaces.json': '' }),
    ),
  )
  const { run } = createRecordingRunner()

  const result = await runPluginsApply({
    parsed: createEnabledManifest(),
    paths,
    prune: true,
    run,
  })

  assert.ok(
    result.messages.includes(
      'cache not pruned: no known marketplaces were found',
    ),
  )
  await access(join(paths.cache, 'official', 'alpha', '1.0.0'))
})

void test('pruning keeps a marketplace this same apply added', async () => {
  const files = createPluginsHomeFiles()
  const known = '.claude/plugins/known_marketplaces.json'
  const home = await createTempPluginsHome({
    ...files,
    [known]: JSON.stringify({ other: { source: { source: 'github' } } }),
    '.claude/plugins/cache/left-over/x/1/plugin.json': '{}',
  })
  const paths = createPluginsPaths(home)

  const result = await runPluginsApply({
    parsed: createEnabledManifest(),
    paths,
    prune: true,
    run: async () => {
      await writeFile(join(home, known), files[known] ?? '')
      return { ok: true, output: '' }
    },
  })

  assert.ok(result.messages.includes('pruned 1 orphan cache directories'))
  await access(join(paths.cache, 'official', 'alpha', '1.0.0'))
})
