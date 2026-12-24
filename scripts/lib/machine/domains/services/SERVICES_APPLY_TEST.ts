import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createRecordingRunner } from '../../exec/fixtures/createRecordingRunner'
import { apply } from './apply'
import { createServiceDefinition } from './fixtures/createServiceDefinition'
import { createServicesManifest } from './fixtures/createServicesManifest'
import { createUnscheduledService } from './fixtures/createUnscheduledService'
import { plan } from './plan'
import { read } from './read'
import { renderServiceUnits } from './renderServiceUnits'

void test('launchd apply writes the plist and bootstraps it', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { calls, run } = createRecordingRunner()

  const result = await apply({
    manifest: createServicesManifest(),
    paths: { platform: 'launchd', directory },
    state: {},
    uid: 501,
    run,
  })

  assert.deepEqual(result.written, ['com.cristian.library-loop.plist'])
  assert.deepEqual(result.reloaded, ['com.cristian.library-loop.plist'])
  assert.deepEqual(result.failed, [])

  const plistPath = join(directory, 'com.cristian.library-loop.plist')
  const [unit] = renderServiceUnits({
    service: createServiceDefinition(),
    platform: 'launchd',
  })
  assert.equal(await readFile(plistPath, 'utf8'), unit?.contents)

  assert.deepEqual(
    calls.map(({ argv }) => argv),
    [
      ['launchctl', 'bootout', 'gui/501', plistPath],
      ['launchctl', 'bootstrap', 'gui/501', plistPath],
    ],
  )
})

void test('a converged unit triggers no write and no reload', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { calls, run } = createRecordingRunner()
  const [unit] = renderServiceUnits({
    service: createServiceDefinition(),
    platform: 'launchd',
  })

  const result = await apply({
    manifest: createServicesManifest(),
    paths: { platform: 'launchd', directory },
    state: unit === undefined ? {} : { [unit.file]: unit.contents },
    uid: 501,
    run,
  })

  assert.deepEqual(result.written, [])
  assert.deepEqual(calls, [])
  assert.deepEqual(await readdir(directory), [])
})

void test('a tolerated bootout failure still bootstraps and reports success', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { calls, run } = createRecordingRunner(['bootout'])

  const result = await apply({
    manifest: createServicesManifest(),
    paths: { platform: 'launchd', directory },
    state: {},
    uid: 501,
    run,
  })

  assert.deepEqual(result.failed, [])
  assert.deepEqual(result.reloaded, ['com.cristian.library-loop.plist'])
  assert.equal(calls.length, 2)
})

void test('a unit that did not load is planned again until it loads', async () => {
  const manifest = createServicesManifest()

  for (const { platform, failing } of [
    { platform: 'launchd' as const, failing: 'bootstrap' },
    { platform: 'systemd' as const, failing: 'enable' },
    { platform: 'systemd' as const, failing: 'daemon-reload' },
  ]) {
    const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
    const paths = { platform, directory }
    const { run } = createRecordingRunner([failing])

    const first = await apply({ manifest, paths, state: {}, uid: 501, run })
    assert.notEqual(first.failed.length, 0)

    const second = await apply({
      manifest,
      paths,
      state: await read(paths),
      uid: 501,
      run: createRecordingRunner().run,
    })
    assert.deepEqual(second.failed, [])
    assert.notEqual(second.reloaded.length, 0, failing)
    assert.deepEqual(plan({ manifest, platform, state: await read(paths) }), [])
  }
})

void test('an update that did not load puts the previous unit back', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const paths = { platform: 'launchd' as const, directory }
  const file = 'com.cristian.library-loop.plist'
  await writeFile(join(directory, file), '<plist>previous</plist>')

  const result = await apply({
    manifest: createServicesManifest(),
    paths,
    state: await read(paths),
    uid: 501,
    run: createRecordingRunner(['bootstrap']).run,
  })

  assert.deepEqual(result.written, [])
  assert.deepEqual(result.failed, [`${file}: command failed`])
  assert.equal(
    await readFile(join(directory, file), 'utf8'),
    '<plist>previous</plist>',
  )
})

void test('a service that already runs is restarted on its new command', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { calls, run } = createRecordingRunner()

  await apply({
    manifest: { version: 1, services: [createUnscheduledService()] },
    paths: { platform: 'systemd', directory },
    state: { 'com.cristian.stayawake.service': 'old' },
    uid: 1000,
    run,
  })

  assert.deepEqual(calls.at(-1)?.argv, [
    'systemctl',
    '--user',
    'restart',
    'com.cristian.stayawake.service',
  ])
})

void test('systemd apply reloads the daemon once and enables the timer, not the service', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { calls, run } = createRecordingRunner()

  const result = await apply({
    manifest: createServicesManifest(),
    paths: { platform: 'systemd', directory },
    state: {},
    uid: 1000,
    run,
  })

  assert.deepEqual(result.written, [
    'com.cristian.library-loop.service',
    'com.cristian.library-loop.timer',
  ])
  assert.deepEqual(
    calls.map(({ argv }) => argv),
    [
      ['systemctl', '--user', 'daemon-reload'],
      [
        'systemctl',
        '--user',
        'enable',
        '--now',
        'com.cristian.library-loop.timer',
      ],
    ],
  )
})

void test('the written state round-trips through read', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'services-apply-'))
  const { run } = createRecordingRunner()
  const paths = { platform: 'launchd' as const, directory }

  await apply({
    manifest: createServicesManifest(),
    paths,
    state: {},
    uid: 501,
    run,
  })

  const again = await apply({
    manifest: createServicesManifest(),
    paths,
    state: await read(paths),
    uid: 501,
    run,
  })

  assert.deepEqual(again.written, [])
})
