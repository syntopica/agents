import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { createTempConfigFile } from './fixtures/createTempConfigFile'
import { readClaudeServersFromFile } from './fixtures/readClaudeServersFromFile'
import { writeJsonServers } from './writeJsonServers'

void test('foreign keys and servers survive, and a second write is identical', async () => {
  const path = await createTempConfigFile(
    'settings.json',
    JSON.stringify({
      theme: 'dark',
      hooks: { BeforeTool: [] },
      mcpServers: { foreign: { command: 'x' } },
    }),
  )
  const servers = { serena: { command: 'serena' } }

  await writeJsonServers({ path, servers, ownedNames: [] })
  const first = await readFile(path, 'utf8')
  assert.deepEqual(JSON.parse(first), {
    theme: 'dark',
    hooks: { BeforeTool: [] },
    mcpServers: { foreign: { command: 'x' }, serena: { command: 'serena' } },
  })

  await writeJsonServers({ path, servers, ownedNames: ['serena'] })
  assert.equal(await readFile(path, 'utf8'), first)
})

void test('a stale owned server is removed and a foreign one is kept', async () => {
  const path = await createTempConfigFile(
    'mcp.json',
    JSON.stringify({
      mcpServers: { stale: { command: 'old' }, foreign: { command: 'keep' } },
    }),
  )

  await writeJsonServers({ path, servers: {}, ownedNames: ['stale'] })
  assert.deepEqual(await readClaudeServersFromFile(path), {
    foreign: { command: 'keep' },
  })
})

for (const contents of ['{ "account": "kept", }', '["account"]']) {
  void test(`a file holding ${contents} is refused and left as it is`, async () => {
    const path = await createTempConfigFile('.claude.json', contents)

    await assert.rejects(
      writeJsonServers({ path, servers: { a: {} }, ownedNames: [] }),
      /is not a valid JSON object/u,
    )
    assert.equal(await readFile(path, 'utf8'), contents)
  })
}
