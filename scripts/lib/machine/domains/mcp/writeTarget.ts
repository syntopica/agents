import type { WriteTargetInput } from './types/WriteTargetInput'
import { writeCodexConfig } from './writeCodexConfig'
import { writeJsonServers } from './writeJsonServers'

export const writeTarget = async ({
  path,
  rendered: { servers, skipped, toml },
  ownedNames,
}: WriteTargetInput) => {
  // A skipped server is still wanted, so its installed entry is not ours to drop.
  const replaceable = ownedNames.filter((name) => !skipped.includes(name))

  if (toml === undefined) {
    await writeJsonServers({ path, servers, ownedNames: replaceable })
    return
  }

  await writeCodexConfig({
    path,
    toml,
    ownedNames: replaceable,
    renderedNames: Object.keys(servers),
  })
}
