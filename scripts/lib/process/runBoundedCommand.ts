import { spawn } from 'node:child_process'
import type { CommandOutput } from './types/CommandOutput'
import type { RunBoundedCommandOptions } from './types/RunBoundedCommandOptions'

/**
 * Runs a command without a shell, keeps the end of its output and gives up
 * after `timeoutMs`. Rejects only when the process cannot start.
 */
export const runBoundedCommand = (
  options: RunBoundedCommandOptions,
): Promise<CommandOutput> =>
  new Promise((resolve, reject) => {
    const child = spawn(options.command, options.args, {
      env: options.env,
      shell: false,
    })
    let stdout = ''
    let output = ''
    child.stdout.on('data', (chunk: Buffer) => {
      stdout = `${stdout}${chunk.toString()}`.slice(-65_536)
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
      resolve({ stdout, output, exitCode: null, timedOut: true })
    }, options.timeoutMs)

    child.on('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('close', (exitCode) => {
      clearTimeout(timer)
      resolve({ stdout, output, exitCode, timedOut: false })
    })
  })
