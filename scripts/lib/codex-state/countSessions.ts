import type { ArchivedPath } from './types/ArchivedPath'

/** A session with a plain and a compressed file is one session. */
export const countSessions = (entries: ArchivedPath[]): number =>
  new Set(entries.map(({ relativePath }) => relativePath.replace(/\.zst$/, '')))
    .size
