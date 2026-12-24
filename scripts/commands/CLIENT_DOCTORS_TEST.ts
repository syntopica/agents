import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createValidPlatformManifest } from '../lib/platform-health/fixtures/createValidPlatformManifest'
import { installFakeTool } from './fixtures/installFakeTool'
import { runCommandWithEnv } from './fixtures/runCommandWithEnv'

void test('connectors:doctor reports a failing client next to the healthy one', async () => {
  const home = await mkdtemp(join(tmpdir(), 'client-doctors-'))
  await installFakeTool(
    join(home, '.local/bin/claude'),
    "printf 'files: command - ✔ Connected\\n'",
  )
  await installFakeTool(join(home, '.local/bin/codex'), 'exit 1')
  const connector = {
    id: 'files',
    match: 'files',
    profiles: ['claude-personal', 'codex'],
    ownership: 'account',
    probe: 'native-cli',
    criticality: 'required',
  }
  await writeFile(
    join(home, 'connectors.json'),
    JSON.stringify({ version: 1, connectors: [connector] }),
  )
  await writeFile(join(home, 'mcp.json'), JSON.stringify({ servers: {} }))

  const run = runCommandWithEnv(
    { HOME: home, PATH: '/usr/bin:/bin' },
    'run-connector-doctor.ts',
    '--instance',
    home,
  )
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /1 endpoint connected/)
  assert.match(run.stdout, /codex mcp list could not run or failed/)
})

void test('agents:doctor keeps every row when only desktop applications are installed', async () => {
  const home = await mkdtemp(join(tmpdir(), 'client-doctors-'))
  await mkdir(join(home, '.cursor'))
  await writeFile(join(home, '.cursor/mcp.json'), '{"mcpServers":{}}')
  await writeFile(join(home, '.claude.json'), '{}')
  await writeFile(
    join(home, 'connectors.json'),
    JSON.stringify({
      version: 1,
      connectors: [
        {
          id: 'files',
          match: 'files',
          profiles: ['claude-personal'],
          ownership: 'machine',
          probe: 'native-cli',
          criticality: 'required',
        },
      ],
    }),
  )
  const manifest = createValidPlatformManifest()
  await writeFile(
    join(home, 'platforms.json'),
    JSON.stringify({
      ...manifest,
      platforms: manifest.platforms.map((platform) =>
        platform.registryId === 'cursor' || platform.registryId === 'claude'
          ? {
              registryId: platform.registryId,
              capabilities:
                platform.registryId === 'cursor'
                  ? ['mcp', 'security']
                  : ['mcp'],
              probe: {
                appPaths: [`$HOME/${platform.registryId}.app`],
                configPaths: [],
              },
            }
          : { ...platform, probe: { configPaths: ['$HOME/absent'] } },
      ),
    }),
  )
  const run = () =>
    runCommandWithEnv(
      { HOME: home, PATH: '/usr/bin:/bin' },
      'run-agent-doctor.ts',
      '--instance',
      home,
    )

  await mkdir(join(home, 'cursor.app'))
  const cursorOnly = run()
  assert.equal(cursorOnly.status, 0, cursorOnly.stdout + cursorOnly.stderr)
  assert.match(cursorOnly.stdout, /cursor.*mcp:healthy.*security:unsupported/)

  await mkdir(join(home, 'claude.app'))
  const withClaude = run()
  assert.equal(withClaude.status, 1, withClaude.stderr)
  assert.match(withClaude.stdout, /claude.*mcp:failed/)
  assert.match(withClaude.stdout, /cursor.*mcp:healthy/)
})
