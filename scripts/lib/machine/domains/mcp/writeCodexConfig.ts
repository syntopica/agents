import { readFileOrEmpty } from '../../files/readFileOrEmpty'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { stripOwnedTomlBlocks } from './stripOwnedTomlBlocks'
import type { WriteCodexConfigInput } from './types/WriteCodexConfigInput'

export const writeCodexConfig = async ({
  path,
  toml,
  ownedNames,
  renderedNames,
}: WriteCodexConfigInput) => {
  const body = stripOwnedTomlBlocks(
    await readFileOrEmpty(path),
    new Set([...ownedNames, ...renderedNames]),
  )
  const sections = [body, toml.trim()].filter((section) => section !== '')

  await writeFileAtomically(path, `${sections.join('\n\n')}\n`)
}
