import { clipToBytes } from './clipToBytes'

/** Bounds a batch by count and by bytes; `perBatch` below one means no count. */
export const chunkRequests = (
  requests: string[],
  perBatch: number,
  maxBytes: number,
) => {
  const batches: string[][] = []
  let bytes = Infinity

  for (const text of requests) {
    const request = clipToBytes(text, maxBytes - 1)
    const size = Buffer.byteLength(request) + 1 // its line break
    const batch = batches.at(-1)
    if (
      batch === undefined ||
      bytes + size > maxBytes ||
      batch.length === perBatch
    ) {
      batches.push([request])
      bytes = size
    } else {
      batch.push(request)
      bytes += size
    }
  }

  return batches
}
