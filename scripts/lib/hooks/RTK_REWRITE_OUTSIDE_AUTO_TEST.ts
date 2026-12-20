import assert from 'node:assert/strict'
import test from 'node:test'
import { rtkBashCall as call } from './rtkBashCall'
import { runRtkRewriteOutsideAuto } from './runRtkRewriteOutsideAuto'

/**
 * In auto mode a hook that changes a tool call's input voids the classifier's
 * verdict, and the call comes back refused: measured 2026-12-20 on Orca bot
 * chats at 2-26 retries per session. Plan mode runs the same classifier on
 * shell commands by default, so only the unreviewed modes reach rtk.
 */

void test('leaves the command alone where a classifier reviews it', () => {
  for (const mode of ['auto', 'plan']) {
    assert.equal(
      runRtkRewriteOutsideAuto(call({ permission_mode: mode })),
      '',
      mode,
    )
  }
})

void test('leaves it alone when the mode cannot be read', () => {
  for (const input of [
    call({}),
    call({ permission_mode: null }),
    call({ permission_mode: 'someFutureMode' }),
    '{not json',
    '',
  ]) {
    assert.equal(runRtkRewriteOutsideAuto(input), '', input)
  }
})

void test('hands the unreviewed modes to rtk with the input intact', () => {
  for (const mode of [
    'default',
    'acceptEdits',
    'dontAsk',
    'bypassPermissions',
  ]) {
    const input = call({ permission_mode: mode })
    assert.equal(
      runRtkRewriteOutsideAuto(input),
      `rewritten hook claude\n${input}`,
      mode,
    )
  }
})
