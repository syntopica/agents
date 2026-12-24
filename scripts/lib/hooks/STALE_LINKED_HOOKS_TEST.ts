import assert from 'node:assert/strict'
import { appendFile, copyFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { SRC_HOOKS_DIR } from '../../constants/SRC_HOOKS_DIR'
import { copyHooksIntoPluginRoot } from '../plugins/builders/copyHooksIntoPluginRoot'
import { findStaleLinkedHooks } from './findStaleLinkedHooks'

void test('a linked build is current, and an edited or unbuilt file is stale', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'stale-hooks-'))
  const linked = path.join(home, '.agents/hooks')
  try {
    await copyHooksIntoPluginRoot({
      srcHooksDir: SRC_HOOKS_DIR,
      pluginHooksDir: linked,
    })
    assert.deepEqual(findStaleLinkedHooks(home), [])

    await appendFile(path.join(linked, 'stop-verification-gate.sh'), '\n')
    await copyFile(
      path.join(SRC_HOOKS_DIR, 'hooks.json'),
      path.join(linked, 'hooks.json'),
    )
    assert.deepEqual(
      new Set(findStaleLinkedHooks(home)),
      new Set(['hooks.json', 'stop-verification-gate.sh']),
    )
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
