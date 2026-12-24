import { listRolloutFiles } from './listRolloutFiles'

/**
 * One file for each session. Codex reads the plain file when the compressed
 * copy is still beside it, and so does everything that counts sessions here.
 */
export const listCodexRollouts = async (root: string) => {
  const files = await listRolloutFiles(root)
  const known = new Set(files)

  return files.filter(
    (file) => !file.endsWith('.zst') || !known.has(file.slice(0, -4)),
  )
}
