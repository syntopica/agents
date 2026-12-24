import zlib from 'node:zlib'

/** Node before 22.15 has no zstd: there the sessions are reported as not read. */
export const ZSTD_TEST_OPTIONS = { skip: !('zstdCompressSync' in zlib) }
