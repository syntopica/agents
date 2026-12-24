import { promises as fs } from 'node:fs'
import path from 'node:path'
import { copyDirRecursive } from '../../../operations/copyDirRecursive'
import { pathExists } from '../../link/operations/pathExists'
import type { CopyHooksIntoPluginRootInput } from './types/CopyHooksIntoPluginRootInput'
import { writePluginHooks } from './writePluginHooks'

export const copyHooksIntoPluginRoot = async ({
  srcHooksDir,
  pluginHooksDir,
}: CopyHooksIntoPluginRootInput): Promise<number> => {
  if (!(await pathExists(srcHooksDir))) return 0

  await fs.rm(pluginHooksDir, { recursive: true, force: true })
  await copyDirRecursive(srcHooksDir, pluginHooksDir)
  await writePluginHooks(path.join(pluginHooksDir, 'hooks.json'))

  const entries = await fs.readdir(pluginHooksDir)
  return entries.length
}
