import assert from 'node:assert/strict'
import test from 'node:test'
import { containsSensitiveGuidanceContent } from './containsSensitiveGuidanceContent'

void test('Codex OAuth tokens and JSON credential fields are rejected', () => {
  const jwt = `eyJ${'a'.repeat(12)}.${'b'.repeat(12)}.${'c'.repeat(12)}`
  for (const value of [
    jwt,
    `Bearer ${'oauth'.repeat(8)}`,
    JSON.stringify({ access_token: jwt }),
    JSON.stringify({ id_token: jwt }),
    JSON.stringify({ refresh_token: 'refresh-token-material' }),
  ])
    assert.equal(containsSensitiveGuidanceContent(value), true)
})

void test('ordinary guidance about credential handling remains valid', () => {
  assert.equal(
    containsSensitiveGuidanceContent(
      'Never print credential values. Inspect authentication metadata only.',
    ),
    false,
  )
})

void test('the 1Password product name is not a password label', () => {
  assert.equal(
    containsSensitiveGuidanceContent(
      'Never store one outside 1Password: a key goes into the vault.',
    ),
    false,
  )
  assert.equal(containsSensitiveGuidanceContent('password: hunter2'), true)
  assert.equal(containsSensitiveGuidanceContent('db_password=hunter2'), true)
})

void test('the word authorization before a colon is prose unless a value follows', () => {
  assert.equal(
    containsSensitiveGuidanceContent(
      'That request is the authorization: say in one line how many runs.',
    ),
    false,
  )
  for (const value of [
    'Authorization: Basic dXNlcjpwYXNz',
    'authorization=a1b2c3d4e5',
    'Authorization: a1b2c3d4e5',
  ])
    assert.equal(containsSensitiveGuidanceContent(value), true)
})
