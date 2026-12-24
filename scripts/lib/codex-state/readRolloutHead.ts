import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream'
import zlib from 'node:zlib'

/** The first `limit` bytes of a session, plain or compressed. */
export const readRolloutHead = async (
  path: string,
  limit: number,
): Promise<Buffer> => {
  const stored = createReadStream(path)
  const stream = path.endsWith('.zst')
    ? pipeline(stored, zlib.createZstdDecompress(), () => {
        // The loop below gets the same error from the stream it reads.
      })
    : stored
  const chunks: Buffer[] = []
  let size = 0

  for await (const chunk of stream) {
    chunks.push(chunk as Buffer)
    size += (chunk as Buffer).length
    if (size >= limit) break
  }

  return Buffer.concat(chunks).subarray(0, limit)
}
