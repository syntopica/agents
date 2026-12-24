import { readExistingJson } from '../../files/readExistingJson'
import { writeFileAtomically } from '../../files/writeFileAtomically'
import { sortRecordKeys } from './sortRecordKeys'
import { toServerRecord } from './toServerRecord'
import type { WriteJsonServersInput } from './types/WriteJsonServersInput'

/** Claude, Cursor and Gemini keep their servers under the same JSON key. */
export const writeJsonServers = async ({
  path,
  servers,
  ownedNames,
}: WriteJsonServersInput) => {
  const existing = await readExistingJson(path)
  const foreign = Object.entries(toServerRecord(existing['mcpServers'])).filter(
    ([name]) => !ownedNames.includes(name),
  )
  const mcpServers = sortRecordKeys({
    ...Object.fromEntries(foreign),
    ...servers,
  })

  await writeFileAtomically(
    path,
    `${JSON.stringify({ ...existing, mcpServers }, null, 2)}\n`,
  )
}
