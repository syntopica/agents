import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { makeStopGateProject } from './constants/makeStopGateProject'
import { runStopGate } from './runStopGate'

/**
 * The gate has one loud behaviour and several silent ones. Testing only the
 * block would let it regress into blocking everything, or into never firing -
 * the failure that let "it's done" claims through on non-Node projects.
 */

void test('blocks when a failing check exists', () => {
  for (const [label, files] of [
    ['package.json', { 'package.json': '{"scripts":{"check":"exit 1"}}' }],
    ['composer.json', { 'composer.json': '{"scripts":{"check":"exit 1"}}' }],
    ['Makefile', { Makefile: 'check:\n\t@exit 1\n' }],
    ['justfile', { justfile: 'check:\n    exit 1\n' }],
  ] as [string, Record<string, string>][]) {
    const reason = runStopGate(makeStopGateProject(files, true))
    assert.notEqual(reason, null, `${label}: expected a block`)
    assert.match(String(reason), /Verification gate FAILED/, label)
  }
})

void test('recognizes Codex apply_patch edits', () => {
  const reason = runStopGate(
    makeStopGateProject(
      { 'package.json': '{"scripts":{"check":"exit 1"}}' },
      true,
      'apply_patch',
    ),
  )
  assert.notEqual(reason, null)
  assert.match(String(reason), /Verification gate FAILED/)
})

void test('stays silent when the check passes', () => {
  assert.equal(
    runStopGate(
      makeStopGateProject(
        { 'package.json': '{"scripts":{"check":"exit 0"}}' },
        true,
      ),
    ),
    null,
  )
  assert.equal(
    runStopGate(makeStopGateProject({ Makefile: 'check:\n\t@exit 0\n' }, true)),
    null,
  )
})

void test('stays silent when no timeout command is installed', (t) => {
  const dir = makeStopGateProject({ Makefile: 'check:\n\t@exit 1\n' }, true)
  const bin = path.join(dir, 'bin')
  mkdirSync(bin)
  const originalPath = process.env['PATH'] ?? ''
  t.after(() => {
    process.env['PATH'] = originalPath
  })
  const link = (name: string) => {
    const source = originalPath
      .split(path.delimiter)
      .map((entry) => path.join(entry, name))
      .find((file) => existsSync(file))
    assert.ok(source, `${name} is not installed`)
    symlinkSync(source, path.join(bin, name))
  }
  for (const name of [
    ...['bash', 'cat', 'cut', 'find', 'grep', 'make', 'mkdir', 'python3'],
    ...['sh', 'shasum', 'tail', 'tr', 'wc'],
  ])
    link(name)
  process.env['PATH'] = bin
  assert.equal(runStopGate(dir), null)

  link('timeout')
  appendFileSync(
    path.join(dir, 'transcript.jsonl'),
    '\n' + JSON.stringify({ name: 'Edit' }),
  )
  assert.match(String(runStopGate(dir)), /Verification gate FAILED/)
})

void test('stays silent when the project defines no check target', () => {
  assert.equal(
    runStopGate(makeStopGateProject({ 'package.json': '{}' }, true)),
    null,
  )
  assert.equal(
    runStopGate(makeStopGateProject({ 'README.md': 'hi' }, true)),
    null,
  )
})

void test('stays silent when nothing was edited this session', () => {
  assert.equal(
    runStopGate(
      makeStopGateProject(
        { 'package.json': '{"scripts":{"check":"exit 1"}}' },
        false,
      ),
    ),
    null,
  )
})

void test('re-checks only when the transcript gained an edit', () => {
  const dir = makeStopGateProject(
    { 'package.json': '{"scripts":{"check":"exit 0"}}' },
    true,
  )
  assert.equal(runStopGate(dir), null)
  writeFileSync(
    path.join(dir, 'package.json'),
    '{"scripts":{"check":"exit 1"}}',
  )
  appendFileSync(
    path.join(dir, 'transcript.jsonl'),
    '\n' + JSON.stringify({ name: 'Read' }),
  )
  assert.equal(runStopGate(dir), null, 'a turn without edits must not re-run')
  appendFileSync(
    path.join(dir, 'transcript.jsonl'),
    '\n' + JSON.stringify({ name: 'Edit' }),
  )
  assert.match(String(runStopGate(dir)), /Verification gate FAILED/)
  assert.match(
    String(runStopGate(dir)),
    /Verification gate FAILED/,
    'a block must not consume the edit',
  )
})

void test('skips a repo whose slow marker is named by its path hash', () => {
  const dir = makeStopGateProject(
    { 'package.json': '{"scripts":{"check":"exit 1"}}' },
    true,
  )
  // The name a person computes by hand: the resolved path, no trailing newline.
  const name = createHash('sha1')
    .update(realpathSync(dir))
    .digest('hex')
    .slice(0, 16)
  const stateDir = path.join(dir, '.cache', 'stop-verification-gate')
  mkdirSync(stateDir, { recursive: true })
  writeFileSync(path.join(stateDir, `${name}.slow`), '')
  assert.equal(runStopGate(dir), null)
})
