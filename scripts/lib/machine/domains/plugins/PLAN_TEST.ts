import assert from 'node:assert/strict'
import test from 'node:test'
import { createPluginsManifest } from './fixtures/createPluginsManifest'
import { createPluginsState } from './fixtures/createPluginsState'
import { plan } from './plan'
import { toDeclaredPluginsManifest } from './toDeclaredPluginsManifest'
import { toManifest } from './toManifest'

void test('a converged machine plans no change', () => {
  const changes = plan({
    manifest: createPluginsManifest(),
    state: createPluginsState({
      enabledByProfile: {
        'claude-personal': { 'alpha@official': false },
        'claude-secondary': { 'alpha@official': false },
      },
    }),
  })

  assert.deepEqual(changes, [])
})

void test('an undeclared installed plugin is planned for removal', () => {
  const changes = plan({
    manifest: createPluginsManifest({ plugins: [] }),
    state: createPluginsState(),
  })

  assert.deepEqual(changes, [
    { operation: 'remove', id: 'alpha@official', detail: '1.0.0' },
  ])
})

void test('a declared plugin that is not installed is installed and then set as declared', () => {
  const changes = plan({
    manifest: createPluginsManifest(),
    state: createPluginsState({ installed: [] }),
  })

  assert.deepEqual(changes, [
    { operation: 'install', id: 'alpha@official', detail: '1.0.0' },
    {
      operation: 'disable',
      id: 'alpha@official',
      detail: 'claude-personal is enabled',
      profile: 'claude-personal',
    },
  ])
})

void test('a version drift is planned as a pin with both versions named', () => {
  const changes = plan({
    manifest: createPluginsManifest({
      plugins: [
        {
          id: 'alpha@official',
          version: '2.0.0',
          enabled: { 'claude-personal': false, 'claude-secondary': false },
        },
      ],
    }),
    state: createPluginsState({
      enabledByProfile: {
        'claude-personal': { 'alpha@official': false },
        'claude-secondary': { 'alpha@official': false },
      },
    }),
  })

  assert.deepEqual(changes, [
    { operation: 'pin', id: 'alpha@official', detail: '1.0.0 -> 2.0.0' },
  ])
})

void test('a plugin a profile does not name is already off there', () => {
  assert.deepEqual(
    plan({ manifest: createPluginsManifest(), state: createPluginsState() }),
    [],
  )
})

void test('an enablement is planned per profile and names the current state', () => {
  const changes = plan({
    manifest: createPluginsManifest({
      plugins: [
        {
          id: 'alpha@official',
          version: '1.0.0',
          enabled: { 'claude-personal': false, 'claude-secondary': true },
        },
      ],
    }),
    state: createPluginsState({
      enabledByProfile: {
        'claude-personal': { 'alpha@official': true },
        'claude-secondary': {},
      },
    }),
  })

  assert.deepEqual(changes, [
    {
      operation: 'disable',
      id: 'alpha@official',
      detail: 'claude-personal is enabled',
      profile: 'claude-personal',
    },
    {
      operation: 'enable',
      id: 'alpha@official',
      detail: 'claude-secondary is undeclared',
      profile: 'claude-secondary',
    },
  ])
})

void test('a manifest captured from a machine plans no change on that machine', () => {
  const state = createPluginsState({
    installed: [
      ...createPluginsState().installed,
      {
        id: 'beta@official',
        scope: 'project',
        version: '1.0.0',
        installPath: '/cache/official/beta/1.0.0',
      },
    ],
    enabledByProfile: {
      'claude-personal': { 'alpha@official': true },
      'claude-secondary': {},
    },
  })

  assert.deepEqual(
    plan({ manifest: toDeclaredPluginsManifest(toManifest(state)), state }),
    [],
  )
})

void test('a missing marketplace is added before the plugins are installed', () => {
  const changes = plan({
    manifest: createPluginsManifest(),
    state: createPluginsState({ installed: [], marketplaces: [] }),
  })

  assert.deepEqual(
    changes.map(({ operation, id }) => `${operation} ${id}`),
    [
      'add-marketplace official',
      'install alpha@official',
      'disable alpha@official',
    ],
  )
})
