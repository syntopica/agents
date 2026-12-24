/** The data is damaged or cut short, as opposed to a file nobody could open. */
export const isBrokenZstdError = (error: unknown): boolean =>
  error instanceof Error &&
  'code' in error &&
  typeof error.code === 'string' &&
  /^(?:ZSTD_error_|Z_BUF_ERROR$)/.test(error.code)
