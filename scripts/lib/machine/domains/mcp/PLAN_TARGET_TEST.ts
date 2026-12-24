import assert from 'node:assert/strict'
import test from 'node:test'
import { planForClaude } from './fixtures/planForClaude'
import { SINGLE_SERVER_MANIFEST } from './fixtures/SINGLE_SERVER_MANIFEST'
import type { McpManifest } from './types/McpManifest'

void test('a server missing from the machine is added', () => {
  const changes = planForClaude({ manifest: SINGLE_SERVER_MANIFEST })
  assert.deepEqual(changes, [
    { target: 'claude-personal', name: 'serena', operation: 'add' },
  ])
})

void test('an identical server produces no change', () => {
  const actual = { serena: { type: 'stdio', command: 'uvx' } }
  const ownedNames = ['serena']

  assert.deepEqual(
    planForClaude({ manifest: SINGLE_SERVER_MANIFEST, actual, ownedNames }),
    [],
  )
})

void test('object key order does not create a false update', () => {
  const actual = { serena: { command: 'uvx', type: 'stdio' } }
  const ownedNames = ['serena']

  assert.deepEqual(
    planForClaude({ manifest: SINGLE_SERVER_MANIFEST, actual, ownedNames }),
    [],
  )
})

void test('a differing server is updated', () => {
  const actual = {
    serena: { type: 'stdio', command: 'old-command' },
  }
  const ownedNames = ['serena']

  assert.deepEqual(
    planForClaude({ manifest: SINGLE_SERVER_MANIFEST, actual, ownedNames }),
    [{ target: 'claude-personal', name: 'serena', operation: 'update' }],
  )
})

void test('an owned server dropped from the manifest is removed', () => {
  const actual = {
    serena: { type: 'stdio', command: 'uvx' },
    stale: { type: 'stdio' },
  }
  const ownedNames = ['serena', 'stale']

  assert.deepEqual(
    planForClaude({ manifest: SINGLE_SERVER_MANIFEST, actual, ownedNames }),
    [{ target: 'claude-personal', name: 'stale', operation: 'remove' }],
  )
})

void test('a foreign server is never removed', () => {
  const actual = {
    serena: { type: 'stdio', command: 'uvx' },
    someoneElse: { type: 'stdio' },
  }
  const ownedNames = ['serena']

  assert.deepEqual(
    planForClaude({ manifest: SINGLE_SERVER_MANIFEST, actual, ownedNames }),
    [],
  )
})

void test('a server needing a missing secret is not planned as an add', () => {
  const secretManifest: McpManifest = {
    servers: {
      context7: {
        targets: ['claude-personal'],
        transport: 'http',
        url: 'https://mcp.context7.com/mcp',
        headers: { CONTEXT7_API_KEY: { from_env: 'ABSENT' } },
      },
    },
  }

  assert.deepEqual(planForClaude({ manifest: secretManifest }), [])
})
