import { readFileOrEmpty } from '../../files/readFileOrEmpty'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { keepUserCodexKeys } from './keepUserCodexKeys'
import { listMovedCodexServers } from './listMovedCodexServers'
import { stripOwnedTomlBlocks } from './stripOwnedTomlBlocks'
import type { WriteCodexConfigInput } from './types/WriteCodexConfigInput'

export const writeCodexConfig = async ({
  path,
  toml,
  ownedNames,
  renderedNames,
}: WriteCodexConfigInput) => {
  const contents = await readFileOrEmpty(path)
  const moved = listMovedCodexServers({ contents, toml })
  const body = stripOwnedTomlBlocks({
    contents,
    drop: new Set([...ownedNames, ...renderedNames]),
    rendered: new Set(renderedNames),
    moved,
  })
  const servers = keepUserCodexKeys({ contents, toml: toml.trim(), moved })
  const sections = [body, servers].filter((section) => section !== '')

  // Codex expands no variables, so this file holds the secret values.
  await writeFileAtomically(path, `${sections.join('\n\n')}\n`, 0o700)
}
