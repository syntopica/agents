/** Only a path that is not there; any other read error is a real failure. */
export const isMissingFileError = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === 'ENOENT'
