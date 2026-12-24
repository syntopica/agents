import assert from 'node:assert/strict'
import test from 'node:test'
import { MACHINE_STATUS } from '../types/MACHINE_STATUS'
import { toRunReport } from './toRunReport'

void test('only a failed domain makes the run fail', () => {
  for (const status of MACHINE_STATUS) {
    const { ok } = toRunReport({
      runId: 'r',
      profile: 'full',
      domains: [
        { domain: 'mcp', status, changes: 0, messages: [] },
        { domain: 'security', status: 'converged', changes: 0, messages: [] },
      ],
    })
    assert.equal(ok, status !== 'failed', status)
  }
})
