import assert from 'node:assert/strict'
import {
  mkdir,
  mkdtemp,
  readFile,
  readlink,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import type { OwnedRecord } from '../lib/machine/ownership/OwnedRecord'
import { createFakeInitSystem } from './fixtures/createFakeInitSystem'
import { createMachineHome } from './fixtures/createMachineHome'
import { runMachineCommand } from './fixtures/runMachineCommand'
import { runMachineCommandIn } from './fixtures/runMachineCommandIn'

void test('diff, apply and rollback agree on one domain', async () => {
  const home = await createMachineHome()
  const mcp = ['--domain', 'mcp']

  const planned = runMachineCommand(home, 'diff', ...mcp)
  assert.equal(planned.status, 0, planned.stderr)
  assert.deepEqual(
    planned.report?.domains.map(({ domain }) => domain),
    ['mcp'],
  )

  const applied = runMachineCommand(home, 'apply', ...mcp)
  assert.equal(applied.status, 0, applied.stderr)
  assert.deepEqual(applied.report?.domains, planned.report.domains)
  assert.equal(applied.report.domains[0]?.changes, 5)
  const runs = join(home, '.agents-machine', 'runs')
  assert.equal((await stat(runs)).mode & 0o777, 0o700)

  const again = runMachineCommand(home, 'apply', ...mcp)
  assert.deepEqual(again.report?.domains, [
    { domain: 'mcp', status: 'converged', changes: 0, messages: [] },
  ])

  const undone = runMachineCommand(
    home,
    'rollback',
    '--to',
    applied.report.runId,
  )
  assert.equal(undone.status, 0, undone.stderr)
  await assert.rejects(stat(join(home, '.claude.json')), { code: 'ENOENT' })
})

void test('rollback makes the init system follow the restored units', async () => {
  const home = await createMachineHome()
  const init = await createFakeInitSystem(home)
  await writeFile(
    join(home, 'machine', 'services.json'),
    JSON.stringify({
      version: 1,
      services: [
        {
          name: 'com.example.rollback-probe',
          workingDirectory: 'p',
          command: 'true',
        },
      ],
    }),
  )

  const applied = runMachineCommand(home, 'apply', '--domain', 'services')
  assert.equal(applied.status, 0, applied.stderr)
  assert.equal(applied.report?.domains[0]?.changes, 1)
  await writeFile(init.log, '')

  const undone = runMachineCommand(home, 'rollback')
  assert.equal(undone.status, 0, undone.stderr)
  assert.match(
    undone.report?.domains[0]?.messages.join('\n') ?? '',
    /stopped com\.example\.rollback-probe/u,
  )
  assert.match(
    await readFile(init.log, 'utf8'),
    /com\.example\.rollback-probe/u,
  )
})

void test('a client that fails makes diff and apply exit 1, and the rest is recorded', async () => {
  const home = await createMachineHome()
  const config = join(home, '.claude.json')
  await writeFile(config, '{ "account": "kept", }')

  for (const command of ['diff', 'apply'] as const) {
    const { status, report } = runMachineCommand(
      home,
      command,
      '--domain',
      'mcp',
    )
    assert.equal(status, 1)
    assert.equal(report?.ok, false)
    assert.equal(report.domains[0]?.status, 'failed')
    assert.ok(report.domains[0].messages[0]?.includes(config))
  }

  assert.equal(await readFile(config, 'utf8'), '{ "account": "kept", }')
  const owned = JSON.parse(
    await readFile(join(home, '.agents-machine', 'owned.json'), 'utf8'),
  ) as OwnedRecord
  assert.deepEqual(owned.mcp?.['claude-personal'], [])
  assert.deepEqual(owned.mcp['cursor'], ['probe'])
})

void test('MCP ownership is on record when a later domain throws', async () => {
  const home = await createMachineHome()
  // Reads as missing, and no directory can be made there.
  await symlink(join(home, 'nowhere'), join(home, '.claude'))

  const { status, report } = runMachineCommand(
    home,
    'apply',
    '--domain',
    'mcp',
    '--domain',
    'security',
  )
  assert.equal(status, 1)
  assert.equal(report, undefined)
  const owned = await readFile(
    join(home, '.agents-machine', 'owned.json'),
    'utf8',
  )
  assert.match(owned, /probe/u)
})

void test('diff refuses what it does not know', async () => {
  const home = await createMachineHome()

  const flag = runMachineCommand(home, 'diff', '--nonsense')
  assert.equal(flag.status, 1)
  assert.match(flag.stderr, /unknown or incomplete argument --nonsense/u)

  const domain = runMachineCommand(home, 'diff', '--domain', 'nonsense')
  assert.equal(domain.status, 1)
  assert.match(
    domain.report?.domains[0]?.messages[0] ?? '',
    /^unknown domain nonsense/u,
  )
})

void test('missing build output fails the capabilities domain and no other', async () => {
  const home = await createMachineHome()
  const checkout = await mkdtemp(join(tmpdir(), 'unbuilt-checkout-'))
  const link = join(home, '.claude', 'rules', 'rocket-agents', 'global')
  await mkdir(join(link, '..'), { recursive: true })
  await symlink(join(checkout, 'dist', 'gone'), link)

  for (const command of ['diff', 'apply'] as const) {
    const { status, report, stderr } = runMachineCommandIn({
      checkout,
      home,
      command,
      args: ['--domain', 'mcp', '--domain', 'capabilities'],
    })
    assert.equal(status, 1, stderr)
    const failed = report?.domains.find(
      ({ domain }) => domain === 'capabilities',
    )
    assert.equal(failed?.status, 'failed')
    assert.match(
      failed.messages.join('\n'),
      /build output is missing: .*rules.*pnpm run build/u,
    )
    assert.equal(
      report?.domains.find(({ domain }) => domain === 'mcp')?.status,
      'changed',
    )
    // The links of the last build stay where they are.
    assert.equal(await readlink(link), join(checkout, 'dist', 'gone'))
  }

  const other = runMachineCommandIn({
    checkout,
    home,
    command: 'diff',
    args: ['--domain', 'mcp'],
  })
  assert.equal(other.status, 0, other.stderr)
})
