import { rename } from 'node:fs/promises'
import { pathExists } from '../../link/operations/pathExists'

/**
 * Puts `staged` where `destination` is and keeps what was there in `previous`.
 * All three must be on one file system; a failed swap puts the old one back.
 */
export const swapDirectory = async (
  staged: string,
  destination: string,
  previous: string,
) => {
  const replaces = await pathExists(destination)
  if (replaces) await rename(destination, previous)
  try {
    await rename(staged, destination)
  } catch (error) {
    if (replaces) await rename(previous, destination)
    throw error
  }
}
