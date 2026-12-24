import { readlink, realpath } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

/** Whether a symlink points inside a directory, dangling or through an alias. */
export const isLinkInto = async (linkPath: string, directory: string) => {
  const root = resolve(directory)
  const target = resolve(dirname(linkPath), await readlink(linkPath))
  const roots = [root, await realpath(root).catch(() => root)]
  const targets = [target, await realpath(linkPath).catch(() => target)]
  return targets.some((path) =>
    roots.some((parent) => path.startsWith(`${parent}${sep}`)),
  )
}
