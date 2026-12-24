import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { SRC_HOOKS_DIR } from '../../../constants/SRC_HOOKS_DIR'
import type { HookEvents } from '../types/HookEvents'
import { buildPluginManifest } from './buildPluginManifest'
import { copyHooksIntoPluginRoot } from './copyHooksIntoPluginRoot'

/**
 * Claude Code installs a plugin with either of these shapes wrong and then
 * loads none of its skills, agents or hooks.
 */

void test('the plugin manifest gives the repository as a string', () => {
  const url = 'https://example.com/plugin.git'
  for (const repository of [url, { type: 'git', url }]) {
    assert.equal(buildPluginManifest({ repository }).repository, url)
  }
})

void test('the plugin keeps every hook, wrapped and quoted', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'plugin-hooks-'))
  try {
    await copyHooksIntoPluginRoot({
      srcHooksDir: SRC_HOOKS_DIR,
      pluginHooksDir: directory,
    })
    const source = JSON.parse(
      await readFile(path.join(SRC_HOOKS_DIR, 'hooks.json'), 'utf8'),
    ) as HookEvents
    const built = JSON.parse(
      await readFile(path.join(directory, 'hooks.json'), 'utf8'),
    ) as Record<string, HookEvents>
    assert.deepEqual(Object.keys(built), ['hooks'])
    assert.deepEqual(
      Object.keys(built['hooks'] ?? {}),
      Object.keys(source),
      'every event',
    )
    const commands = Object.values(built['hooks'] ?? {})
      .flat()
      .flatMap((matcher) => matcher.hooks.map((hook) => hook.command))
    assert.ok(commands.length > 0)
    for (const command of commands) {
      assert.match(command, /^"\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/[\w-]+\.sh"$/)
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
