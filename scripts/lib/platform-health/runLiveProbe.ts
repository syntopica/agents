import { spawn } from 'node:child_process'
import { classifyLiveProbe } from './classifyLiveProbe'
import type { LiveProbeDefinition } from './types/LiveProbeDefinition'
import type { LiveProbeResult } from './types/LiveProbeResult'

export const runLiveProbe = async (
  definition: LiveProbeDefinition,
  env: NodeJS.ProcessEnv = process.env,
): Promise<LiveProbeResult> =>
  new Promise((resolve) => {
    const child = spawn(definition.command, definition.args, {
      env,
      shell: false,
    })
    const base = {
      platformId: definition.platformId,
      capability: definition.capability,
    }
    let output = ''

    child.stdout.on('data', (chunk: Buffer) => {
      output = `${output}${chunk.toString()}`.slice(-65_536)
    })
    child.stderr.on('data', (chunk: Buffer) => {
      output = `${output}${chunk.toString()}`.slice(-65_536)
    })

    const timer = setTimeout(() => {
      child.kill('SIGTERM')
      const force = setTimeout(() => child.kill('SIGKILL'), 250)
      child.on('exit', () => {
        clearTimeout(force)
      })
      // A grandchild can hold the pipes open long after the command is gone.
      child.stdout.destroy()
      child.stderr.destroy()
      resolve({
        ...base,
        status: 'failed',
        summary: 'probe timed out',
        timedOut: true,
        exitCode: null,
      })
    }, definition.timeoutMs)

    child.on('error', () => {
      clearTimeout(timer)
      resolve({
        ...base,
        status: 'failed',
        summary: 'probe process could not start',
        timedOut: false,
        exitCode: null,
      })
    })

    child.on('close', (exitCode) => {
      clearTimeout(timer)
      const status = classifyLiveProbe(output, exitCode, definition.capability)
      resolve({
        ...base,
        status,
        summary: `probe completed with ${status}`,
        timedOut: false,
        exitCode,
      })
    })
  })
