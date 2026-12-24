import assert from 'node:assert/strict'
import test from 'node:test'
import { readProfileConnectorStatus } from './readProfileConnectorStatus'
import { runConnectorDoctor } from './runConnectorDoctor'
import type { ConnectorDefinition } from './types/ConnectorDefinition'
import type { ConnectorProfile } from './types/ConnectorProfile'

void test('the explicit Codex doctor dispatches once and returns required failures in its JSON envelope', async () => {
  const definitions: ConnectorDefinition[] = [
    {
      id: 'memstore',
      match: 'memstore',
      profiles: ['codex'],
      ownership: 'machine',
      probe: 'native-cli',
      criticality: 'required',
    },
  ]
  const cases = [
    {
      output: JSON.stringify([{ name: 'memstore' }]),
      status: 'failed',
      summary: 'connector enabled status is unrecognized',
    },
    {
      output: JSON.stringify([{ name: 'memstore', enabled: false }]),
      status: 'disabled',
      summary: 'connector disabled',
    },
    {
      output: JSON.stringify([]),
      status: 'failed',
      summary: 'connector is not listed',
    },
  ] as const

  for (const expected of cases) {
    const profiles: ConnectorProfile[] = []
    const result = await runConnectorDoctor({
      parsed: { ok: true, manifest: { version: 1, connectors: definitions } },
      parsedMcp: {
        ok: true,
        manifest: {
          servers: {
            memstore: {
              targets: ['codex'],
              transport: 'stdio',
              command: 'memstore-mcp',
              args: ['--read-only'],
            },
          },
        },
      },
      requestedProfile: 'codex',
      home: '/test-home',
      env: {},
      inspect: (profile, inspectedDefinitions) => {
        profiles.push(profile)
        return Promise.resolve(
          readProfileConnectorStatus(
            expected.output,
            profile,
            inspectedDefinitions,
          ),
        )
      },
    })

    assert.deepEqual(profiles, ['codex'])
    assert.equal(result.exitCode, 1)
    assert.equal(result.output.ok, false)
    assert.deepEqual(result.output, {
      ok: false,
      connectors: [
        {
          id: 'memstore',
          profile: 'codex',
          status: expected.status,
          criticality: 'required',
          boundary: 'client',
          summary: expected.summary,
        },
      ],
    })
  }
})

void test('an unresolved Codex server does not hide the Claude results', async () => {
  const connector: ConnectorDefinition = {
    id: 'codex-only',
    match: 'codex-only',
    profiles: ['codex'],
    ownership: 'machine',
    probe: 'native-cli',
    criticality: 'required',
  }
  const run = (requestedProfile: string | undefined) =>
    runConnectorDoctor({
      parsed: {
        ok: true,
        manifest: {
          version: 1,
          connectors: [
            connector,
            {
              ...connector,
              id: 'files',
              match: 'files',
              profiles: ['claude-personal'],
            },
          ],
        },
      },
      parsedMcp: { ok: true, manifest: { servers: {} } },
      requestedProfile,
      home: '/test-home',
      env: {},
      inspect: (profile, inspectedDefinitions) =>
        Promise.resolve(
          readProfileConnectorStatus(
            profile === 'codex'
              ? JSON.stringify([{ name: 'codex-only', enabled: true }])
              : 'files: command - ✔ Connected',
            profile,
            inspectedDefinitions,
          ),
        ),
    })

  const personal = await run('personal')
  assert.equal(personal.exitCode, 0, JSON.stringify(personal.output))

  const all = await run(undefined)
  assert.equal(all.exitCode, 1)
  assert.ok('connectors' in all.output)
  assert.deepEqual(
    all.output.connectors.map(({ id, status, summary }) => [
      id,
      status,
      summary,
    ]),
    [
      ['files', 'healthy', '1 endpoint connected'],
      [
        'codex-only',
        'failed',
        'required Codex MCP configuration cannot be resolved',
      ],
    ],
  )
})
