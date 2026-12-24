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
  const body = stripOwnedTomlBlocks({
    contents: await readFileOrEmpty(path),
    drop: new Set([...ownedNames, ...renderedNames]),
    rendered: new Set(renderedNames),
  })
  const sections = [body, toml.trim()].filter((section) => section !== '')

  // Codex expands no variables, so this file holds the secret values.
  await writeFileAtomically(path, `${sections.join('\n\n')}\n`, 0o700)
}
