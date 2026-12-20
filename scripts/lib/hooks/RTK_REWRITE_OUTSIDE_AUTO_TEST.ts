import assert from 'node:assert/strict'
import test from 'node:test'
import { runRtkRewriteOutsideAuto } from './runRtkRewriteOutsideAuto'

/**
 * In auto mode a hook that changes a tool call's input voids the classifier's
 * verdict, and the call comes back refused: measured 2026-12-20 on Orca bot
 * chats at 2-26 retries per session.
 */

void test('leaves the command alone in auto mode', () => {
  assert.equal(runRtkRewriteOutsideAuto('auto'), '')
})

void test('hands every other mode to rtk', () => {
  for (const mode of ['bypassPermissions', 'default', 'acceptEdits', '']) {
    assert.equal(runRtkRewriteOutsideAuto(mode), 'rewritten hook claude', mode)
  }
})
