import assert from 'node:assert/strict'
import test from 'node:test'
import { apply } from '../apply'
import { createDeclaredContext7Manifest } from '../fixtures/createDeclaredContext7Manifest'
import { createEmptyMcpState } from '../fixtures/createEmptyMcpState'
import { createTempTargetPaths } from '../fixtures/createTempTargetPaths'
import { EMPTY_OWNED } from '../fixtures/EMPTY_OWNED'
import { everyClientManifest } from '../fixtures/everyClientManifest'
import { HOME_AND_SECRET_ARG_MANIFEST } from '../fixtures/HOME_AND_SECRET_ARG_MANIFEST'
import { read } from '../read'
import type { McpManifest } from '../types/McpManifest'
import { captureMcpManifest } from './captureMcpManifest'

void test('a live server is captured with every target that carries it', () => {
  const state = createEmptyMcpState()
  state.byTarget['claude-personal']['serena'] = {
    command: 'serena',
    args: ['start-mcp-server'],
  }
  state.byTarget.cursor['serena'] = {
    command: 'serena',
    args: ['start-mcp-server'],
  }

  const capture = captureMcpManifest({
    state,
    declared: createDeclaredContext7Manifest(),
    env: {},
  })

  assert.deepEqual(capture.manifest.servers['serena'], {
    targets: ['claude-personal', 'cursor'],
    transport: 'stdio',
    command: 'serena',
    args: ['start-mcp-server'],
  })
  assert.deepEqual(capture.refused, [])
})

void test('a concrete value is replaced by the reference the tracked manifest already declares', () => {
  const secret = 'c7-live-value-000'
  const state = createEmptyMcpState()
  state.byTarget['claude-personal']['context7'] = {
    type: 'http',
    url: 'https://mcp.context7.com/mcp',
    headers: { CONTEXT7_API_KEY: secret },
  }

  const capture = captureMcpManifest({
    state,
    declared: createDeclaredContext7Manifest(),
    env: {},
  })

  assert.deepEqual(capture.manifest.servers['context7'], {
    targets: ['claude-personal'],
    transport: 'http',
    url: 'https://mcp.context7.com/mcp',
    headers: { CONTEXT7_API_KEY: { from_env: 'CONTEXT7_API_KEY' } },
  })
  assert.equal(JSON.stringify(capture).includes(secret), false)
})

void test('a server with an undeclared concrete value is refused instead of captured', () => {
  const secret = 'brave-live-value-000'
  const state = createEmptyMcpState()
  state.byTarget.gemini['brave-search'] = {
    command: 'npx',
    env: { BRAVE_API_KEY: secret },
  }

  const capture = captureMcpManifest({
    state,
    declared: createDeclaredContext7Manifest(),
    env: {},
  })

  assert.equal(Object.hasOwn(capture.manifest.servers, 'brave-search'), false)
  assert.deepEqual(
    capture.refused.map((refusal) => `${refusal.server} ${refusal.field}`),
    ['brave-search env.BRAVE_API_KEY'],
  )
  assert.equal(JSON.stringify(capture).includes(secret), false)
})

void test('a codex http header bound to an environment variable captures as that reference', () => {
  const state = createEmptyMcpState()
  state.byTarget.codex['context7'] = {
    url: '"https://mcp.context7.com/mcp"',
    'env_http_headers.CONTEXT7_API_KEY': '"CONTEXT7_API_KEY"',
  }

  const capture = captureMcpManifest({ state, declared: undefined, env: {} })

  assert.deepEqual(capture.manifest.servers['context7'], {
    targets: ['codex'],
    transport: 'http',
    url: 'https://mcp.context7.com/mcp',
    headers: { CONTEXT7_API_KEY: { from_env: 'CONTEXT7_API_KEY' } },
  })
  assert.deepEqual(capture.refused, [])
})

void test('a codex environment sub-table with an undeclared value is refused', () => {
  const secret = 'paperclip-live-value-000'
  const state = createEmptyMcpState()
  state.byTarget.codex['paperclip'] = {
    command: '"paperclip-mcp"',
    'env.PAPERCLIP_API_URL': `"${secret}"`,
  }

  const capture = captureMcpManifest({ state, declared: undefined, env: {} })

  assert.equal(Object.hasOwn(capture.manifest.servers, 'paperclip'), false)
  assert.deepEqual(
    capture.refused.map((refusal) => refusal.field),
    ['env.PAPERCLIP_API_URL'],
  )
  assert.equal(JSON.stringify(capture).includes(secret), false)
})

void test('codex approval and timeout policy is captured, not silently dropped', () => {
  const state = createEmptyMcpState()
  state.byTarget.codex['memstore'] = {
    command: '"memstore-mcp"',
    args: '["--read-only"]',
    required: 'true',
    startup_timeout_sec: '15',
    default_tools_approval_mode: '"writes"',
  }

  const capture = captureMcpManifest({ state, declared: undefined, env: {} })

  assert.deepEqual(capture.manifest.servers['memstore'], {
    targets: ['codex'],
    transport: 'stdio',
    command: 'memstore-mcp',
    args: ['--read-only'],
    startup_timeout_sec: 15,
    required: true,
    default_tools_approval_mode: 'writes',
  })
})

void test('a capture right after an apply gives the manifest back', async () => {
  const env = { PROBE_KEY: 'private-value' }
  const { probe } = HOME_AND_SECRET_ARG_MANIFEST.servers
  assert.ok(probe)
  const manifest: McpManifest = {
    servers: {
      off: { ...probe, disabled: true },
      probe,
      literal: {
        targets: ['cursor', 'codex'],
        transport: 'stdio',
        command: 'x',
        env: { MODE: 'fast' },
        required: true,
      },
      overridden: {
        targets: ['claude-personal', 'codex'],
        transport: 'stdio',
        command: 'x',
        target_overrides: { codex: { args_append: ['--ui'] } },
      },
    },
  }
  const paths = await createTempTargetPaths()
  await apply({ manifest, paths, owned: EMPTY_OWNED, env })

  assert.deepEqual(
    captureMcpManifest({ state: await read(paths), declared: manifest, env }),
    { manifest, refused: [] },
  )
})

void test('a literal the manifest holds is kept and any other is refused', () => {
  const state = createEmptyMcpState()
  state.byTarget.cursor['probe'] = {
    command: 'moved',
    env: { MODE: 'fast', OTHER: 'private-value' },
  }
  const declared: McpManifest = {
    servers: {
      probe: {
        targets: ['cursor'],
        transport: 'stdio',
        command: 'x',
        env: { MODE: 'fast' },
      },
    },
  }

  const refused = captureMcpManifest({ state, declared, env: {} })
  assert.deepEqual(
    refused.refused.map(({ field }) => field),
    ['env.OTHER'],
  )
  assert.doesNotMatch(JSON.stringify(refused), /private-value/u)

  state.byTarget.cursor['probe'] = { command: 'moved', env: { MODE: 'fast' } }
  assert.deepEqual(captureMcpManifest({ state, declared, env: {} }).manifest, {
    servers: {
      probe: {
        targets: ['cursor'],
        transport: 'stdio',
        command: 'moved',
        env: { MODE: 'fast' },
      },
    },
  })
})

void test('a server that is not the same on every client is refused by name', () => {
  const state = createEmptyMcpState()
  state.byTarget.cursor['probe'] = { command: 'x', args: ['--ui'] }
  state.byTarget.codex['probe'] = { command: '"x"', required: 'true' }

  const { manifest, refused } = captureMcpManifest({
    state,
    declared: undefined,
    env: {},
  })
  assert.deepEqual(manifest.servers, {})
  assert.deepEqual(refused, [
    {
      server: 'probe',
      field: 'targets',
      reason: 'its definition is not the same on codex, cursor',
    },
  ])

  state.byTarget.cursor['probe'] = { command: 'x' }
  assert.deepEqual(
    captureMcpManifest({ state, declared: undefined, env: {} }).manifest,
    {
      servers: {
        probe: {
          targets: ['codex', 'cursor'],
          transport: 'stdio',
          command: 'x',
          required: true,
        },
      },
    },
  )
})

void test('installed arguments that can hold a secret are never captured', () => {
  const state = createEmptyMcpState()
  state.byTarget.codex['probe'] = {
    command: '"x"',
    args: '["--key", "private-value"]',
  }

  const capture = captureMcpManifest({
    state,
    declared: everyClientManifest({
      transport: 'stdio',
      command: 'x',
      args: ['--key', { from_env: 'PROBE_KEY' }],
    }),
    env: {},
  })
  assert.deepEqual(
    capture.refused.map(({ field }) => field),
    ['args'],
  )
  assert.doesNotMatch(JSON.stringify(capture), /private-value/u)
})
