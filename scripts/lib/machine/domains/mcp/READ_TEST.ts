import assert from 'node:assert/strict'
import { dirname } from 'node:path'
import test from 'node:test'
import { createTempConfigFile as tempFile } from './fixtures/createTempConfigFile'
import { normalizeCodexServer } from './normalizeCodexServer'
import { readClaudeServers } from './readClaudeServers'
import { readCodexServers } from './readCodexServers'

void test('claude servers are read from mcpServers', async () => {
  const path = await tempFile(
    '.claude.json',
    JSON.stringify({ mcpServers: { a: { type: 'stdio' } } }),
  )
  assert.deepEqual(await readClaudeServers(path), { a: { type: 'stdio' } })
})

void test('a missing claude config reads as empty', async () => {
  assert.deepEqual(await readClaudeServers('/nonexistent/path.json'), {})
})

void test('a zero-byte config reads as empty instead of throwing', async () => {
  const path = await tempFile('mcp_config.json', '')
  assert.deepEqual(await readClaudeServers(path), {})
})

void test('a corrupt config is refused by name, without quoting it', async () => {
  const path = await tempFile('broken.json', '{ "token": "private-value", }')
  await assert.rejects(readClaudeServers(path), (error: Error) => {
    assert.ok(error.message.includes(path))
    assert.equal(error.message.includes('private-value'), false)
    assert.equal(error.cause, undefined)
    return true
  })
})

void test('a config that is there but cannot be read is not taken for empty', async () => {
  const directory = dirname(await tempFile('unused', ''))
  await assert.rejects(readClaudeServers(directory), { code: 'EISDIR' })
  await assert.rejects(readCodexServers(directory), { code: 'EISDIR' })
})

void test('codex tables are read into a record', async () => {
  const path = await tempFile(
    'config.toml',
    [
      'model = "gpt-5.6"',
      '',
      '[mcp_servers.codegraph]',
      'command = "codegraph"',
      'args = ["serve", "--mcp"]',
      '',
      '[mcp_servers.codegraph.env]',
      'FOO = "bar"',
      '',
      '[other_section]',
      'key = "value"',
    ].join('\n'),
  )
  const servers = await readCodexServers(path)
  assert.deepEqual(Object.keys(servers), ['codegraph'])
  assert.equal(servers['codegraph']?.['command'], '"codegraph"')
  assert.equal(servers['codegraph']['env.FOO'], '"bar"')
})

void test('sections after mcp_servers do not leak into the last server', async () => {
  const path = await tempFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'command = "a"',
      '',
      '[sandbox]',
      'mode = "workspace-write"',
    ].join('\n'),
  )
  const servers = await readCodexServers(path)
  assert.equal(servers['a']?.['mode'], undefined)
})

void test('an array over several lines and a header with a comment are read', async () => {
  const path = await tempFile(
    'config.toml',
    ['[mcp_servers.a] # note', 'args = [', '  "x",', '  "y",', ']'].join('\n'),
  )
  const servers = await readCodexServers(path)
  assert.deepEqual(normalizeCodexServer(servers['a'] ?? {}), {
    args: ['x', 'y'],
  })
})

void test('a missing codex config reads as empty', async () => {
  assert.deepEqual(await readCodexServers('/nonexistent/config.toml'), {})
})

void test('codex tables written inline or with dotted keys read like sub-tables', async () => {
  const path = await tempFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'command = "a"',
      `env = { K = "v=1, 2", 'L' = 'w' } # note`,
      '[mcp_servers.b]',
      'url = "https://example.com/mcp"',
      'http_headers."X-Region" = "eu"',
      '[mcp_servers.b.env_http_headers]',
      '"X-Key" = "KEY_VARIABLE"',
    ].join('\n'),
  )
  const servers = await readCodexServers(path)

  assert.deepEqual(normalizeCodexServer(servers['a'] ?? {}), {
    command: 'a',
    env: { K: 'v=1, 2', L: 'w' },
  })
  assert.deepEqual(normalizeCodexServer(servers['b'] ?? {}), {
    url: 'https://example.com/mcp',
    http_headers: { 'X-Region': 'eu' },
    env_http_headers: { 'X-Key': 'KEY_VARIABLE' },
  })
})
