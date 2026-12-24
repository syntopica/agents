import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { SRC_HOOKS_DIR } from '../../constants/SRC_HOOKS_DIR'
import { copyHooksIntoPluginRoot } from '../plugins/builders/copyHooksIntoPluginRoot'
import { findUnreachableHooks } from './findUnreachableHooks'

void test('an enabled plugin makes its hooks reachable only when it can load', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'unreachable-hooks-'))
  const plugin = path.join(home, 'dist/plugins/claude')
  const pluginHooksDir = path.join(plugin, 'hooks')
  try {
    await mkdir(path.join(home, '.claude'))
    await mkdir(path.join(plugin, '.claude-plugin'), { recursive: true })
    await writeFile(
      path.join(home, '.claude/settings.json'),
      JSON.stringify({ enabledPlugins: { 'fixture@market': true } }),
    )
    await writeFile(
      path.join(plugin, '.claude-plugin/plugin.json'),
      JSON.stringify({ name: 'fixture' }),
    )
    await copyHooksIntoPluginRoot({
      srcHooksDir: SRC_HOOKS_DIR,
      pluginHooksDir,
    })
    assert.deepEqual(findUnreachableHooks(home, path.join(home, 'dist')), [])

    await copyFile(
      path.join(SRC_HOOKS_DIR, 'hooks.json'),
      path.join(pluginHooksDir, 'hooks.json'),
    )
    assert.ok(
      findUnreachableHooks(home, path.join(home, 'dist')).includes(
        'stop-verification-gate.sh',
      ),
    )
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

void test('a hook named only in the permissions is unreachable, also before a build', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'unreachable-hooks-'))
  const settings = path.join(home, '.claude/settings.json')
  const hook = 'stop-verification-gate.sh'
  await mkdir(path.join(home, '.claude'))
  await writeFile(
    settings,
    JSON.stringify({ permissions: { allow: [`Bash(${hook}:*)`] } }),
  )
  assert.ok(findUnreachableHooks(home, path.join(home, 'dist')).includes(hook))

  await writeFile(
    settings,
    JSON.stringify({ hooks: { Stop: [{ hooks: [{ command: hook }] }] } }),
  )
  assert.ok(!findUnreachableHooks(home, path.join(home, 'dist')).includes(hook))
})
