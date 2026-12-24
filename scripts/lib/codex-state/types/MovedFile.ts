/** A file a repair or an archive run took away, and where it goes back. */
export interface MovedFile {
  name: string
  storedPath: string
  originalPath: string
  sha256: string
  mode: number
}
