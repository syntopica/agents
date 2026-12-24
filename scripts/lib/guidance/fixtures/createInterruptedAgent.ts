import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../../../constants/ROOT'

/** A separate process that runs a never-ending agent, with its own temporary folder. */
export const createInterruptedAgent = async () => {
  const root = await mkdtemp(join(tmpdir(), 'guidance-interrupt-'))
  const scratchRoot = join(root, 'scratch')
  const bootstrap = join(root, 'bootstrap')
  const marker = join(root, 'agent-marker')
  await mkdir(scratchRoot)
  await writeFile(bootstrap, 'staged', { mode: 0o600 })
  const policy = {
    version: 1,
    requiredInvariants: [],
    officialDocumentationOrigins: { claude: [], codex: [] },
    maxOutputBytes: 10_000,
    agentCommand: [
      process.execPath,
      '-e',
      "process.on('SIGTERM',()=>{});setInterval(()=>{},1000)",
      marker,
    ],
    agentBootstrapFiles: [bootstrap],
    timeoutMs: 120_000,
  }
  const runner = join(root, 'run.ts')
  await writeFile(
    runner,
    `import { runReconciliationAgent } from ${JSON.stringify(join(ROOT, 'scripts/lib/guidance/runReconciliationAgent.ts'))}
void runReconciliationAgent(${JSON.stringify(policy)}, '{}').catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
`,
  )
  const child = spawn(process.execPath, ['--import', 'tsx', runner], {
    cwd: ROOT,
    env: { ...process.env, TMPDIR: scratchRoot },
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  return { root, scratchRoot, marker, child }
}
