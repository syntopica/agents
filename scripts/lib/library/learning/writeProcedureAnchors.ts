import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import type { LibraryClassifyPrevious } from './types/LibraryClassifyPrevious'

/** Lists the names already in use, so a classifier reuses them. */
export const writeProcedureAnchors = async (learningDir: string) => {
  const anchorsPath = join(learningDir, 'procedure-anchors.txt')
  try {
    const previous = JSON.parse(
      await fs.readFile(join(learningDir, 'procedures.json'), 'utf8'),
    ) as LibraryClassifyPrevious[]
    const anchors = previous
      .map((item) => item.name)
      .filter((name): name is string => typeof name === 'string')
      .slice(0, 100)
    if (anchors.length > 0)
      await fs.writeFile(anchorsPath, `${anchors.join('\n')}\n`)
  } catch {
    // No usable list to derive them from: the anchors already there still hold.
  }
  await fs.appendFile(anchorsPath, '')

  return anchorsPath
}
