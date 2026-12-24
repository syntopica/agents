import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import zlib from 'node:zlib'

/**
 * Codex compresses the sessions it no longer writes to. The default import is
 * on purpose: Node before 22.15 has no zstd, and there a named import would
 * stop the whole command instead of failing on the one file.
 */
export const readRolloutBytes = async (path: string): Promise<Buffer> => {
  const stored = await readFile(path)
  return path.endsWith('.zst') ? promisify(zlib.zstdDecompress)(stored) : stored
}
