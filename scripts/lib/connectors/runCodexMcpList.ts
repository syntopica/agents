import { runBoundedCommand } from '../process/runBoundedCommand'
import { MCP_LIST_TIMEOUT_MS } from './constants/MCP_LIST_TIMEOUT_MS'

export const runCodexMcpList = async (
  executable = 'codex',
  timeoutMs = MCP_LIST_TIMEOUT_MS,
): Promise<string> => {
  const { stdout, exitCode } = await runBoundedCommand({
    command: executable,
    args: ['mcp', 'list', '--json'],
    env: process.env,
    timeoutMs,
  })
  if (exitCode !== 0) throw new Error('Codex MCP list failed')
  return stdout
}
