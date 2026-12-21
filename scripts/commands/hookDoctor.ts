import path from 'node:path'
import { findCodexHookRegistrationIssues } from '../lib/hooks/findCodexHookRegistrationIssues'
import { findUnwrappedRtkHooks } from '../lib/hooks/findUnwrappedRtkHooks'
import { readCodexHooksSnapshot } from '../lib/hooks/readCodexHooksSnapshot'
import { CANONICAL_HOOKS_DIR } from '../lib/link/constants/CANONICAL_HOOKS_DIR'

export const main = async () => {
  const cwd = process.cwd()
  const snapshot = await readCodexHooksSnapshot(cwd)
  const issues = [
    ...findCodexHookRegistrationIssues(snapshot, cwd, CANONICAL_HOOKS_DIR),
    ...findUnwrappedRtkHooks(
      path.join(process.env['HOME'] ?? '', '.claude/settings.json'),
    ),
  ]
  console.log(JSON.stringify({ ok: issues.length === 0, issues }, null, 2))
  if (issues.length > 0) process.exitCode = 1
}
