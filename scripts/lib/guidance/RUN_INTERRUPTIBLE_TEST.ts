import assert from 'node:assert/strict'
import test from 'node:test'
import { runInterruptible } from './runInterruptible'

void test('a run interrupted after its work finished does not return a result', async () => {
  const before = process.listenerCount('SIGTERM')
  await assert.rejects(
    runInterruptible(async () => {
      process.emit('SIGTERM', 'SIGTERM')
      return await Promise.resolve('done')
    }),
    /interrupted by SIGTERM/u,
  )
  assert.equal(process.listenerCount('SIGTERM'), before)
})
