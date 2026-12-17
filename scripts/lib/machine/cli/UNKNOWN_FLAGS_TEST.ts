import assert from 'node:assert/strict'
import test from 'node:test'
import { unknownFlags } from './unknownFlags'

void test('flags outside the known set are reported, single-dash included', () => {
  assert.deepEqual(
    unknownFlags(['node', 'command', '--help', '-h', '-dry-run'], {
      switches: ['--json', '--dry-run'],
      valued: ['--target'],
    }),
    ['--help', '-h', '-dry-run'],
  )
})

void test('a valued flag never swallows a dash-led token as its value', () => {
  assert.deepEqual(
    unknownFlags(['node', 'command', '--target', '--help'], {
      switches: [],
      valued: ['--target'],
    }),
    ['--target (no value)', '--help'],
  )
})

void test('stray positionals and a trailing valued flag are reported', () => {
  assert.deepEqual(
    unknownFlags(['node', 'command', 'stray', '--target'], {
      switches: [],
      valued: ['--target'],
    }),
    ['stray', '--target (no value)'],
  )
})

void test('known switches and valued flags with their values pass', () => {
  assert.deepEqual(
    unknownFlags(
      ['node', 'command', '--json', '--target', 'codex', '--dry-run'],
      {
        switches: ['--json', '--dry-run'],
        valued: ['--target'],
      },
    ),
    [],
  )
})

void test('the leading separator pnpm passes through is not a flag', () => {
  assert.deepEqual(
    unknownFlags(['node', 'command', '--', '--json', '--help'], {
      switches: ['--json'],
      valued: [],
    }),
    ['--help'],
  )
})
