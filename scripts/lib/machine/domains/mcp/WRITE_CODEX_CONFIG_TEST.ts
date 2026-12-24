import assert from 'node:assert/strict'
import { chmod, readFile, stat } from 'node:fs/promises'
import test from 'node:test'
import { createTempConfigFile } from './fixtures/createTempConfigFile'
import { writeCodexConfig } from './writeCodexConfig'

void test('settings outside mcp_servers are preserved', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    ['model = "gpt-5.6-sol"', 'model_reasoning_effort = "high"', ''].join('\n'),
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "a"',
    ownedNames: [],
    renderedNames: ['a'],
  })

  const written = await readFile(path, 'utf8')
  assert.match(written, /model = "gpt-5\.6-sol"/)
  assert.match(written, /model_reasoning_effort = "high"/)
})

void test('a foreign server block survives', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    ['[mcp_servers.foreign]', 'command = "keep-me"', ''].join('\n'),
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "a"',
    ownedNames: [],
    renderedNames: ['a'],
  })

  const written = await readFile(path, 'utf8')
  assert.match(written, /\[mcp_servers\.foreign\]/)
  assert.match(written, /command = "keep-me"/)
})

void test('an owned block is replaced rather than duplicated', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    ['[mcp_servers.a]', 'command = "old"', ''].join('\n'),
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "new"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })

  const written = await readFile(path, 'utf8')
  assert.equal(written.match(/\[mcp_servers\.a\]/g)?.length, 1)
  assert.match(written, /command = "new"/)
  assert.equal(written.includes('command = "old"'), false)
})

void test('an owned sub-table is removed with its parent', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'command = "old"',
      '',
      '[mcp_servers.a.env]',
      'K = "v"',
      '',
      '[sandbox]',
      'mode = "x"',
    ].join('\n'),
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "new"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })

  const written = await readFile(path, 'utf8')
  assert.equal(written.includes('K = "v"'), false)
  assert.match(written, /\[sandbox\]/)
})

void test('writing twice leaves an identical file', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    'model = "gpt-5.6-sol"\n',
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "a"',
    ownedNames: [],
    renderedNames: ['a'],
  })
  const first = await readFile(path, 'utf8')

  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "a"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })
  assert.equal(await readFile(path, 'utf8'), first)
})

void test('a comment after a replaced block stays with the table it introduces', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'command = "old"',
      '',
      '# BEGIN generated skills trim (rocket-agents)',
      '[[skills.config]]',
      'path = "/skills/a/SKILL.md"',
      'enabled = false',
      '# END generated skills trim (rocket-agents)',
      '',
    ].join('\n'),
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "new"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })

  const written = await readFile(path, 'utf8')
  assert.match(
    written,
    /# BEGIN generated skills trim \(rocket-agents\)\n\[\[skills\.config\]\]/u,
  )
  assert.doesNotMatch(written, /command = "old"/u)
})

void test('a config that others could read becomes private once it holds secrets', async () => {
  const path = await createTempConfigFile('config.toml', '')
  await chmod(path, 0o644)

  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "a"',
    ownedNames: [],
    renderedNames: ['a'],
  })
  assert.equal((await stat(path)).mode & 0o777, 0o600)
})

void test('what the renderer does not write stays as long as its server', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.a] # note',
      'command = "old"',
      '',
      '[mcp_servers.a.tools.search]',
      'approval_mode = "prompt"',
      '',
      '[mcp_servers.a.env]',
      'K = "v"',
      '',
      '# kept at the end',
      '',
    ].join('\n'),
  )
  const tools = '[mcp_servers.a.tools.search]\napproval_mode = "prompt"\n'

  for (let run = 0; run < 2; run += 1) {
    await writeCodexConfig({
      path,
      toml: '[mcp_servers.a]\ncommand = "new"',
      ownedNames: ['a'],
      renderedNames: ['a'],
    })
    assert.equal(
      await readFile(path, 'utf8'),
      `\n${tools}\n\n# kept at the end\n\n[mcp_servers.a]\ncommand = "new"\n`,
    )
  }

  await writeCodexConfig({
    path,
    toml: '',
    ownedNames: ['a'],
    renderedNames: [],
  })
  assert.equal((await readFile(path, 'utf8')).trim(), '# kept at the end')
})

void test('a line inside a longer value is not taken for a table', async () => {
  const own = [
    'notes = """',
    '[mcp_servers.a]',
    'command = "an example"',
    '"""',
    'pairs = [',
    '  ["x", "]"], # one ]',
    ']',
  ].join('\n')
  const path = await createTempConfigFile(
    'config.toml',
    `${own}\n\n[mcp_servers.a]\nargs = [\n  "old",\n]\n`,
  )
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\ncommand = "new"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })

  assert.equal(
    await readFile(path, 'utf8'),
    `${own}\n\n[mcp_servers.a]\ncommand = "new"\n`,
  )
})

void test('a config with a value that is never closed is left alone', async () => {
  const broken = '[mcp_servers.a]\nargs = ["old"\n\n[projects.mine]\nx = 1\n'
  const path = await createTempConfigFile('config.toml', broken)

  await assert.rejects(
    writeCodexConfig({
      path,
      toml: '[mcp_servers.a]\ncommand = "new"',
      ownedNames: ['a'],
      renderedNames: ['a'],
    }),
    /never closed/u,
  )
  assert.equal(await readFile(path, 'utf8'), broken)
})

void test('the keys a user set in a server table survive when the server changes', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'command = "old"',
      'env = { K = "v" }',
      'startup_timeout_ms = 5',
      '# only what I use',
      'enabled_tools = [',
      '  "search",',
      ']',
      'cwd = "/work"',
      'tool_timeout_sec = 90 # slow',
      '',
      '[mcp_servers.gone]',
      'command = "x"',
      'enabled = false',
      '',
    ].join('\n'),
  )
  const kept =
    '# only what I use\nenabled_tools = [\n  "search",\n]\ncwd = "/work"\ntool_timeout_sec = 90 # slow\n'

  for (let run = 0; run < 2; run += 1) {
    await writeCodexConfig({
      path,
      toml: '[mcp_servers.a]\ncommand = "new"\n\n[mcp_servers.a.env]\nK = "w"',
      ownedNames: ['a', 'gone'],
      renderedNames: ['a'],
    })
    assert.equal(
      await readFile(path, 'utf8'),
      `[mcp_servers.a]\n${kept}command = "new"\n\n[mcp_servers.a.env]\nK = "w"\n`,
    )
  }

  // Codex refuses a working directory for a server it reaches by URL.
  await writeCodexConfig({
    path,
    toml: '[mcp_servers.a]\nurl = "https://example.com/mcp"',
    ownedNames: ['a'],
    renderedNames: ['a'],
  })
  assert.equal(
    await readFile(path, 'utf8'),
    `[mcp_servers.a]\n${kept.replace('cwd = "/work"\n', '')}url = "https://example.com/mcp"\n`,
  )
})

void test('a sign-in key stays with its host and is not sent to another', async () => {
  const path = await createTempConfigFile(
    'config.toml',
    [
      '[mcp_servers.a]',
      'url = "https://one.example/mcp"',
      'bearer_token_env_var = "ONE_TOKEN"',
      'enabled = false',
      '',
      '[mcp_servers.a.oauth]',
      'client_id = "one-client"',
      '',
    ].join('\n'),
  )
  const moveTo = async (url: string) => {
    await writeCodexConfig({
      path,
      toml: `[mcp_servers.a]\nurl = "${url}"`,
      ownedNames: ['a'],
      renderedNames: ['a'],
    })
    return readFile(path, 'utf8')
  }

  const stayed = await moveTo('https://one.example/v2')
  assert.match(stayed, /"ONE_TOKEN"/u)
  assert.match(stayed, /"one-client"/u)
  const moved = await moveTo('https://two.example/mcp')
  assert.doesNotMatch(moved, /ONE_TOKEN|one-client/u)
  assert.match(moved, /enabled = false/u)
})
