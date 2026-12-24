import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { findProcessByMarker } from './fixtures/findProcessByMarker'
import { killReconciliationFixtureProcess } from './fixtures/killReconciliationFixtureProcess'
import { runReconciliationAgent } from './runReconciliationAgent'
import type { GuidancePolicy } from './types/GuidancePolicy'

void test('reconciliation cleans its owned descendants on success, timeout, overflow and failure', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'guidance-group-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const mode of ['success', 'timeout', 'stdout', 'stderr', 'failure']) {
    const script = join(root, `${mode}.mjs`)
    // The agent acts only once the test has seen its descendant.
    const observedPath = `${root}/${mode}-observed`
    const marker = `${root}/${mode}-descendant`
    await writeFile(
      script,
      `import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
const child=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000);process.send('ready')",${JSON.stringify(marker)}],{stdio:['inherit','inherit','inherit','ipc']});
process.stdin.resume();
child.once('message',()=>{const wait=setInterval(()=>{
 if (!existsSync(${JSON.stringify(observedPath)})) return;
 clearInterval(wait);
 if (${JSON.stringify(mode)}==='success') { console.log(JSON.stringify({pid:child.pid,scratch:process.env.TMPDIR}));process.exit(0); }
 if (${JSON.stringify(mode)}==='failure') process.exit(7);
 if (${JSON.stringify(mode)}==='stdout') process.stdout.write('x'.repeat(20000));
 if (${JSON.stringify(mode)}==='stderr') process.stderr.write('x'.repeat(20000));
},25)});
setInterval(()=>{},1000);
`,
    )
    const policy: GuidancePolicy = {
      version: 1,
      requiredInvariants: [],
      officialDocumentationOrigins: { claude: [], codex: [] },
      maxOutputBytes: 10_000,
      agentCommand: [process.execPath, script],
      // Generous under load: only the timeout mode should ever hit the limit.
      timeoutMs: mode === 'timeout' ? 10_000 : 120_000,
    }
    const operation = runReconciliationAgent(policy, '{}')
    const observed = operation.then(
      (result: unknown) => ({ ok: true, result }),
      (error: unknown) => ({ ok: false, error }),
    )
    const run = { settled: false }
    void observed.then(() => {
      run.settled = true
    })
    let pid: number | undefined
    while (pid === undefined && !run.settled) {
      pid = findProcessByMarker(marker)
      await setTimeout(25)
    }
    assert.ok(
      pid,
      `fixture descendant observed for ${mode}: ${JSON.stringify(await (pid === undefined ? observed : undefined))}`,
    )
    await writeFile(observedPath, '')
    try {
      const outcome = await observed
      assert.equal(outcome.ok, mode === 'success', mode)
      if ('error' in outcome) {
        assert.ok(outcome.error instanceof Error)
        assert.match(
          outcome.error.message,
          /timeout|byte limit|exited with code 7/u,
        )
      }
      assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' }, mode)
    } finally {
      killReconciliationFixtureProcess(pid)
    }
  }
})
