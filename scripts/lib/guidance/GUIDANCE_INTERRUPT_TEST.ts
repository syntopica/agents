import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, rm } from 'node:fs/promises'
import { platform } from 'node:os'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { createInterruptedAgent } from './fixtures/createInterruptedAgent'
import { findProcessByMarker } from './fixtures/findProcessByMarker'
import { killReconciliationFixtureProcess } from './fixtures/killReconciliationFixtureProcess'

void test(
  'an interrupted sync stops its agent and removes the staged files',
  { skip: platform() !== 'darwin' && 'needs the macOS sandbox' },
  async (t) => {
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      const { root, scratchRoot, marker, child } =
        await createInterruptedAgent()
      let stderr = ''
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf8')
      })
      const closed = once(child, 'close')
      let pid: number | undefined
      while (pid === undefined && child.exitCode === null) {
        pid = findProcessByMarker(marker)
        await setTimeout(25)
      }
      assert.ok(pid, stderr)
      t.after(async () => {
        killReconciliationFixtureProcess(pid)
        await rm(root, { recursive: true, force: true })
      })
      const listScratch = async () =>
        (await readdir(scratchRoot)).filter((name) =>
          name.startsWith('guidance-agent-'),
        )
      assert.equal((await listScratch()).length, 1)

      child.kill(signal)
      await closed

      assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' }, signal)
      assert.deepEqual(await listScratch(), [], signal)
      assert.match(stderr, new RegExp(`interrupted by ${signal}`, 'u'))
    }
  },
)
