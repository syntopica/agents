import { spawn } from 'node:child_process'
import { MAX_STDIO_MCP_LINE_LENGTH } from './constants/MAX_STDIO_MCP_LINE_LENGTH'
import { isSupportedStdioMcpInitialization } from './isSupportedStdioMcpInitialization'
import type { StdioMcpProbeResult } from './types/StdioMcpProbeResult'

export const probeStdioMcp = (
  command: string,
  args: string[],
  timeoutMs = 5_000,
  env: Record<string, string> = {},
): Promise<StdioMcpProbeResult> =>
  new Promise((resolve) => {
    const startedAt = performance.now()
    const child = spawn(command, args, {
      env: { ...process.env, ...env },
      shell: false,
      stdio: ['pipe', 'pipe', 'ignore'],
    })
    let buffer = ''
    let finished = false
    const finish = (status: StdioMcpProbeResult['status'], summary: string) => {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      child.kill()
      resolve({
        status,
        boundary: 'client',
        durationMs: Math.round(performance.now() - startedAt),
        summary,
      })
    }
    const timeout = setTimeout(() => {
      finish('failed', 'MCP startup probe timed out')
    }, timeoutMs)
    child.on('error', () => {
      finish('failed', 'MCP process failed to start')
    })
    child.on('close', (code) => {
      if (!finished) {
        finish(
          'failed',
          code === 0 ? 'MCP process exited' : 'MCP process failed',
        )
      }
    })
    // Without a listener, a server that closes its input ends this process.
    child.stdin.on('error', () => {
      finish('failed', 'MCP process closed its input')
    })
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => {
      buffer = `${buffer}${chunk}`
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      if (buffer.length > MAX_STDIO_MCP_LINE_LENGTH) {
        finish('failed', 'MCP startup probe response exceeded limit')
        return
      }
      for (const line of lines) {
        try {
          const response = JSON.parse(line) as unknown
          if (
            typeof response !== 'object' ||
            response === null ||
            Array.isArray(response)
          )
            continue
          const envelope = response as Record<string, unknown>
          if (envelope['id'] === 'connector-doctor-initialize') {
            if (!isSupportedStdioMcpInitialization(response)) {
              finish('failed', 'MCP initialization negotiation is unsupported')
              continue
            }
            child.stdin.write(
              `${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`,
            )
            child.stdin.write(
              `${JSON.stringify({
                jsonrpc: '2.0',
                id: 'connector-doctor-tools-list',
                method: 'tools/list',
                params: {},
              })}\n`,
            )
          }
          if (
            envelope['jsonrpc'] === '2.0' &&
            envelope['id'] === 'connector-doctor-tools-list' &&
            typeof envelope['result'] === 'object' &&
            envelope['result'] !== null &&
            !Array.isArray(envelope['result']) &&
            Array.isArray(
              (envelope['result'] as Record<string, unknown>)['tools'],
            )
          ) {
            finish('healthy', 'MCP initialize and tools/list succeeded')
          }
        } catch {
          continue
        }
      }
    })
    child.stdin.write(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: 'connector-doctor-initialize',
        method: 'initialize',
        params: {
          protocolVersion: '2025-11-25',
          capabilities: {},
          clientInfo: {
            name: 'rocket-agents-connector-doctor',
            version: '1.0.0',
          },
        },
      })}\n`,
    )
  })
