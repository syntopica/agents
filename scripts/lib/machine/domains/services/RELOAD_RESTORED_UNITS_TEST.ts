import assert from 'node:assert/strict'
import test from 'node:test'
import { createRecordingRunner } from '../../exec/fixtures/createRecordingRunner'
import { reloadRestoredUnits } from './reloadRestoredUnits'

void test('launchd drops a unit the rollback removed and loads a changed one', async () => {
  const { calls, run } = createRecordingRunner()

  const result = await reloadRestoredUnits({
    files: ['com.x.new.plist', 'com.x.old.plist', 'com.x.same.plist'],
    before: {
      'com.x.new.plist': 'new',
      'com.x.old.plist': 'new',
      'com.x.same.plist': 'same',
    },
    after: { 'com.x.old.plist': 'old', 'com.x.same.plist': 'same' },
    paths: { platform: 'launchd', directory: '/agents' },
    uid: 501,
    run,
  })

  assert.deepEqual(
    calls.map(({ argv }) => argv.join(' ')),
    [
      'launchctl bootout gui/501/com.x.new',
      'launchctl bootout gui/501 /agents/com.x.old.plist',
      'launchctl bootstrap gui/501 /agents/com.x.old.plist',
    ],
  )
  assert.deepEqual(result, {
    stopped: ['com.x.new.plist'],
    reloaded: ['com.x.old.plist'],
    failed: [],
  })
})

void test('systemd stops, reads the files again and restarts what is left', async () => {
  const { calls, run } = createRecordingRunner()

  await reloadRestoredUnits({
    files: ['new.service', 'new.timer', 'old.service'],
    before: { 'new.service': 'a', 'new.timer': 'a', 'old.service': 'new' },
    after: { 'old.service': 'old' },
    paths: { platform: 'systemd', directory: '/units' },
    uid: 1000,
    run,
  })

  assert.deepEqual(
    calls.map(({ argv }) => argv.slice(2).join(' ')),
    [
      'stop new.service',
      'stop new.timer',
      'daemon-reload',
      'enable old.service',
      'restart old.service',
    ],
  )
})

void test('a unit that does not load again is named', async () => {
  const { run } = createRecordingRunner(['bootstrap'])

  const result = await reloadRestoredUnits({
    files: ['com.x.old.plist'],
    before: { 'com.x.old.plist': 'new' },
    after: { 'com.x.old.plist': 'old' },
    paths: { platform: 'launchd', directory: '/agents' },
    uid: 501,
    run,
  })

  assert.deepEqual(result.failed, ['com.x.old.plist: command failed'])
})
