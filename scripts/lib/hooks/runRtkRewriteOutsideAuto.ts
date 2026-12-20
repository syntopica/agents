import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Run the PreToolUse rtk wrapper on one raw hook input, with a stand-in `rtk`
 * on PATH that prints a fixed marker followed by the stdin it received, and
 * return what the hook printed: the marker and the input when it delegated,
 * '' when it did not.
 *
 * @param {string} hookInput - The hook's stdin, normally a JSON tool call.
 * @returns {string} - The hook's stdout, trimmed.
 */
export const runRtkRewriteOutsideAuto = (hookInput: string): string => {
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../..',
  )
  const hook = path.join(repoRoot, 'src/hooks/rtk-rewrite-outside-auto.sh')
  const bin = mkdtempSync(path.join(tmpdir(), 'rtk-stand-in-'))
  try {
    const rtk = path.join(bin, 'rtk')
    writeFileSync(rtk, '#!/bin/sh\necho rewritten "$@"\ncat\n')
    chmodSync(rtk, 0o755)
    return execFileSync('bash', [hook, 'rtk', 'hook', 'claude'], {
      input: hookInput,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}:${process.env['PATH'] ?? ''}` },
    }).trim()
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
}
