import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Run the PreToolUse rtk wrapper against one Bash tool call, with a stand-in
 * `rtk` on PATH that answers with a fixed rewrite, and return what the hook
 * printed: the stand-in's answer when it delegated, '' when it did not.
 *
 * @param {string} permissionMode - The session's permission mode in the hook input.
 * @returns {string} - The hook's stdout, trimmed.
 */
export const runRtkRewriteOutsideAuto = (permissionMode: string): string => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const hook = path.join(repoRoot, 'src/hooks/rtk-rewrite-outside-auto.sh')
  const bin = mkdtempSync(path.join(tmpdir(), 'rtk-stand-in-'))
  try {
    const rtk = path.join(bin, 'rtk')
    writeFileSync(rtk, '#!/bin/sh\ncat >/dev/null\necho rewritten "$@"\n')
    chmodSync(rtk, 0o755)
    return execFileSync('bash', [hook, 'rtk', 'hook', 'claude'], {
      input: JSON.stringify({
        permission_mode: permissionMode,
        tool_name: 'Bash',
        tool_input: { command: 'cat README.md' },
      }),
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env['PATH'] ?? ''}` },
    }).trim()
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
}
