import assert from 'node:assert/strict'
import test from 'node:test'
import { isRetryDue } from './isRetryDue'

void test('a failed run is repeated on another day, up to the limit', () => {
  const state = { date: '2026-08-23', attempts: 1, failed: ['Classify'] }

  assert.equal(isRetryDue(state, '2026-08-24'), true)
  assert.equal(isRetryDue(state, '2026-08-23'), false)
  assert.equal(isRetryDue({ ...state, attempts: 3 }, '2026-08-24'), false)
  assert.equal(isRetryDue({ ...state, failed: [] }, '2026-08-24'), false)
  assert.equal(isRetryDue(undefined, '2026-08-24'), false)
})
