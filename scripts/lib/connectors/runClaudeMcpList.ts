import { runBoundedCommand } from '../process/runBoundedCommand'
import { MCP_LIST_TIMEOUT_MS } from './constants/MCP_LIST_TIMEOUT_MS'
import { toProfileEnv } from './toProfileEnv'

/**
 * Each profile gets an explicitly built environment. The personal probe used to
 * simply omit the `CLAUDE_CONFIG_DIR` override, which meant it inherited one
 * from the launching session: run from a secondary session, the doctor listed
 * the secondary profile's servers and reported them as claude-personal's, so personal-only
 * connectors read as missing.
 */
export const runClaudeMcpList = async (
  profile: 'claude-personal' | 'claude-secondary',
  home: string,
  executable = 'claude',
  timeoutMs = MCP_LIST_TIMEOUT_MS,
): Promise<string> => {
  const { output, timedOut } = await runBoundedCommand({
    command: executable,
    args: ['mcp', 'list'],
    env: toProfileEnv(profile, home, process.env),
    timeoutMs,
  })
  if (timedOut) throw new Error('Claude MCP list timed out')
  return output
}
