import { readFile, writeFile } from 'node:fs/promises'
import { renderPluginHooks } from './renderPluginHooks'

/** Rewrite a copied hooks.json in the shape a plugin loads. */
export const writePluginHooks = async (hooksPath: string): Promise<void> => {
  const source = await readFile(hooksPath, 'utf8')
  await writeFile(hooksPath, renderPluginHooks(source), 'utf8')
}
