import assert from 'node:assert/strict'
import { chmod, readFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import test from 'node:test'
import { createTempConfigFile } from './fixtures/createTempConfigFile'
import { planInstalledTarget } from './planInstalledTarget'
import { renderTarget } from './renderTarget'
import { writeCodexConfig } from './writeCodexConfig'

void test('an HTTP helper override repairs drift once without duplicating user keys', async (t) => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.notes]',
      'url = "https://example.test/mcp"',
      'http_headers_helper = "/bin/old"',
      'tool_timeout_sec = 20',
    ].join('\n'),
  )
  t.after(() => rm(dirname(path), { recursive: true, force: true }))
  await chmod(path, 0o600)
  const rendered = renderTarget(
    {
      servers: {
        notes: {
          transport: 'http',
          targets: ['codex', 'claude-personal'],
          url: 'https://example.test/mcp',
          target_overrides: {
            codex: { headers_helper: '/bin/current' },
            'claude-personal': { headers_helper: '/bin/other' },
          },
        },
      },
    },
    'codex',
    {},
  )
  const input = {
    target: 'codex' as const,
    path,
    rendered,
    ownedNames: ['notes'],
  }
  assert.deepEqual(await planInstalledTarget(input), [
    { target: 'codex', name: 'notes', operation: 'update' },
  ])
  assert.ok(rendered.toml)
  await writeCodexConfig({
    path,
    toml: rendered.toml,
    ownedNames: ['notes'],
    renderedNames: ['notes'],
  })
  const result = await readFile(path, 'utf8')
  assert.deepEqual(result.match(/http_headers_helper = .+/gu), [
    'http_headers_helper = "/bin/current"',
  ])
  assert.match(result, /tool_timeout_sec = 20/u)
  assert.deepEqual(await planInstalledTarget(input), [])
})

void test('an unmanaged helper remains local to the same endpoint', async (t) => {
  const path = await createTempConfigFile(
    'config.toml',
    '[mcp_servers.notes]\nurl = "https://example.test/mcp"\nhttp_headers_helper = "/bin/user"\n',
  )
  t.after(() => rm(dirname(path), { recursive: true, force: true }))
  await chmod(path, 0o600)
  const rendered = renderTarget(
    {
      servers: {
        notes: {
          targets: ['codex'],
          transport: 'http',
          url: 'https://example.test/mcp',
        },
      },
    },
    'codex',
    {},
  )
  assert.deepEqual(
    await planInstalledTarget({
      target: 'codex',
      path,
      rendered,
      ownedNames: ['notes'],
    }),
    [],
  )
  const options = { path, ownedNames: ['notes'], renderedNames: ['notes'] }
  assert.ok(rendered.toml)
  await writeCodexConfig({ ...options, toml: rendered.toml })
  assert.match(
    await readFile(path, 'utf8'),
    /http_headers_helper = "\/bin\/user"/u,
  )
  await writeCodexConfig({
    ...options,
    toml: rendered.toml.replace('example.test', 'other.test'),
  })
  assert.doesNotMatch(await readFile(path, 'utf8'), /http_headers_helper/u)
})
