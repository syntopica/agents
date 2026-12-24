import assert from 'node:assert/strict'
import { chmod, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { apply } from './apply'
import { MCP_TARGETS } from './constants/MCP_TARGETS'
import { createTempTargetPaths } from './fixtures/createTempTargetPaths'
import { EMPTY_OWNED } from './fixtures/EMPTY_OWNED'
import { everyClientManifest } from './fixtures/everyClientManifest'
import { readClaudeServersFromFile } from './fixtures/readClaudeServersFromFile'
import { preview } from './preview'

void test('a client that fails does not stop the others or lose what they got', async () => {
  const paths = await createTempTargetPaths()
  const broken = '{ "account": "kept", }'
  await writeFile(paths['claude-personal'], broken)
  const manifest = everyClientManifest({ transport: 'stdio', command: 'x' })
  const owned = { ...EMPTY_OWNED, 'claude-personal': ['earlier'] }

  const first = await apply({ manifest, paths, owned, env: {} })
  assert.equal(await readFile(paths['claude-personal'], 'utf8'), broken)
  assert.deepEqual(first.owned, {
    'claude-personal': ['earlier'],
    'claude-secondary': ['probe'],
    codex: ['probe'],
    gemini: ['probe'],
    cursor: ['probe'],
  })
  assert.equal(first.failures.length, 1)
  assert.ok(first.failures[0]?.includes(paths['claude-personal']))

  await apply({
    manifest: { servers: {} },
    paths,
    owned: first.owned,
    env: {},
  })
  assert.deepEqual(await readClaudeServersFromFile(paths.cursor), {})
  assert.doesNotMatch(await readFile(paths.codex, 'utf8'), /probe/u)
})

void test('a codex config that cannot be read is a failure, not an empty file', async () => {
  const paths = await createTempTargetPaths()
  const codex = dirname(paths.codex)
  const manifest = everyClientManifest({ transport: 'stdio', command: 'x' })

  const result = await apply({
    manifest,
    paths: { ...paths, codex },
    owned: EMPTY_OWNED,
    env: {},
  })
  assert.equal(result.failures.length, 1)
  assert.match(result.failures[0] ?? '', /^codex: EISDIR/u)
})

void test('a client directory that does not exist yet is created', async () => {
  const paths = await createTempTargetPaths()
  const cursor = join(dirname(paths.cursor), 'new', 'mcp.json')
  const codex = join(dirname(paths.cursor), 'other', 'config.toml')

  const result = await apply({
    manifest: everyClientManifest({ transport: 'stdio', command: 'x' }),
    paths: { ...paths, cursor, codex },
    owned: EMPTY_OWNED,
    env: {},
  })
  assert.deepEqual(result.failures, [])
  assert.deepEqual(Object.keys(await readClaudeServersFromFile(cursor)), [
    'probe',
  ])
  assert.equal((await stat(codex)).mode & 0o777, 0o600)
})

void test('a converged codex config that others can read is made private', async () => {
  const paths = await createTempTargetPaths()
  const input = {
    manifest: everyClientManifest({ transport: 'stdio', command: 'x' }),
    paths,
    env: {},
  }
  const { owned } = await apply({ ...input, owned: EMPTY_OWNED })
  await chmod(paths.codex, 0o644)
  const contents = await readFile(paths.codex, 'utf8')

  const change = { target: 'codex', name: 'config.toml', operation: 'protect' }
  assert.deepEqual((await preview({ ...input, owned })).changes, [change])
  assert.equal((await stat(paths.codex)).mode & 0o777, 0o644)

  assert.deepEqual((await apply({ ...input, owned })).changes, [change])
  assert.equal((await stat(paths.codex)).mode & 0o777, 0o600)
  assert.equal(await readFile(paths.codex, 'utf8'), contents)
  assert.deepEqual((await preview({ ...input, owned })).changes, [])
})

void test('installed servers and their ownership survive a missing secret', async () => {
  const paths = await createTempTargetPaths()
  const manifest = everyClientManifest({
    transport: 'stdio',
    command: 'x',
    env: { TOKEN: { from_env: 'PROBE_TOKEN' } },
  })
  const first = await apply({
    manifest,
    paths,
    owned: EMPTY_OWNED,
    env: { PROBE_TOKEN: 'set' },
  })
  const claude = await readFile(paths['claude-personal'], 'utf8')
  const codex = await readFile(paths.codex, 'utf8')

  const second = await apply({ manifest, paths, owned: first.owned, env: {} })
  assert.deepEqual(second.changes, [])
  assert.deepEqual(second.owned, first.owned)
  assert.ok(second.missing.includes('PROBE_TOKEN'))
  assert.equal(await readFile(paths['claude-personal'], 'utf8'), claude)
  assert.equal(await readFile(paths.codex, 'utf8'), codex)
})

void test('a skipped server survives when another one in the file changes', async () => {
  const paths = await createTempTargetPaths()
  const { servers } = everyClientManifest({
    transport: 'stdio',
    command: 'x',
    env: { TOKEN: { from_env: 'PROBE_TOKEN' } },
  })
  const { owned } = await apply({
    manifest: { servers },
    paths,
    owned: EMPTY_OWNED,
    env: { PROBE_TOKEN: 'set' },
  })

  await apply({
    manifest: {
      servers: {
        ...servers,
        added: { targets: [...MCP_TARGETS], transport: 'stdio', command: 'y' },
      },
    },
    paths,
    owned,
    env: {},
  })
  assert.deepEqual(Object.keys(await readClaudeServersFromFile(paths.gemini)), [
    'added',
    'probe',
  ])
  assert.match(await readFile(paths.codex, 'utf8'), /\[mcp_servers\.probe\]/u)
})

void test('a disabled server is removed from every client', async () => {
  const paths = await createTempTargetPaths()
  const server = { transport: 'stdio', command: 'x' } as const
  const first = await apply({
    manifest: everyClientManifest(server),
    paths,
    owned: EMPTY_OWNED,
    env: {},
  })

  const second = await apply({
    manifest: everyClientManifest({ ...server, disabled: true }),
    paths,
    owned: first.owned,
    env: {},
  })
  assert.equal(second.changes.length, 5)
  assert.deepEqual(second.owned, EMPTY_OWNED)
  assert.deepEqual(
    await readClaudeServersFromFile(paths['claude-personal']),
    {},
  )
  assert.doesNotMatch(await readFile(paths.codex, 'utf8'), /probe/u)
})

void test('a converged config is not written again', async () => {
  const paths = await createTempTargetPaths()
  const manifest = everyClientManifest({ transport: 'stdio', command: 'x' })
  const { owned } = await apply({
    manifest,
    paths,
    owned: EMPTY_OWNED,
    env: {},
  })
  await utimes(paths['claude-personal'], 1000, 1000)

  const second = await apply({ manifest, paths, owned, env: {} })
  assert.deepEqual(second.changes, [])
  assert.equal((await stat(paths['claude-personal'])).mtimeMs, 1_000_000)
  await rm(dirname(paths.codex), { recursive: true })
})
