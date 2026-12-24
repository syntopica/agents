import assert from 'node:assert/strict'
import test from 'node:test'
import { createReconciliationFixture } from './fixtures/createReconciliationFixture'
import { validateReconciliationResult } from './validators/validateReconciliationResult'
import { validateReconciliationSchema } from './validators/validateReconciliationSchema'

void test('input hashes use a strict normalized array and match every source exactly', () => {
  const fixture = createReconciliationFixture()
  const { policy, runStartedAt, runEndedAt } = fixture
  const result = {
    ...fixture.result,
    inputHashes: [
      { path: 'canonical/shared.md', sha256: 'a'.repeat(64) },
      { path: 'canonical/codex-overlay.md', sha256: 'b'.repeat(64) },
    ],
  }

  const expectedHashes = {
    'canonical/shared.md': 'a'.repeat(64),
    'canonical/codex-overlay.md': 'b'.repeat(64),
  }

  const validated = validateReconciliationResult(
    result,
    policy,
    expectedHashes,
    runStartedAt,
    runEndedAt,
  )
  assert.equal(validated.ok, true)
  assert.deepEqual(
    validated.result.inputHashes.map(({ path }) => path),
    ['canonical/codex-overlay.md', 'canonical/shared.md'],
  )

  const cases = [
    {
      name: 'duplicate',
      inputHashes: [result.inputHashes[0], result.inputHashes[0]],
      expectedError: /duplicate paths/u,
    },
    {
      name: 'missing',
      inputHashes: [result.inputHashes[0]],
      expectedError: /do not match/u,
    },
    {
      name: 'extra',
      inputHashes: [
        ...result.inputHashes,
        { path: 'live/codex/AGENTS.md', sha256: 'c'.repeat(64) },
      ],
      expectedError: /do not match/u,
    },
    {
      name: 'stale',
      inputHashes: [
        { path: 'canonical/shared.md', sha256: 'd'.repeat(64) },
        result.inputHashes[1],
      ],
      expectedError: /do not match/u,
    },
  ]
  for (const { name, inputHashes, expectedError } of cases) {
    const validated = validateReconciliationResult(
      { ...result, inputHashes },
      policy,
      expectedHashes,
      runStartedAt,
      runEndedAt,
    )
    assert.equal(validated.ok, false, `${name} input hashes must be rejected`)
    assert.match(validated.errors.join('\n'), expectedError)
  }

  assert.equal(validateReconciliationSchema(result).length, 0)
  for (const inputHashes of [
    { 'canonical/shared.md': 'a'.repeat(64) },
    [{ path: 'canonical/shared.md' }],
    [{ path: 'canonical/shared.md', sha256: 'a'.repeat(64), unexpected: true }],
  ])
    assert.notEqual(
      validateReconciliationSchema({ ...result, inputHashes }).length,
      0,
      'invalid input hash shape must be rejected',
    )
})
