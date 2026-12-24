import { cp, lstat, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { CapabilityTarget } from './types/CapabilityTarget'

export const replaceCapabilityCopy = async ({
  source,
  target,
}: CapabilityTarget['links'][number]) => {
  const stat = await lstat(source)
  await mkdir(dirname(target), { recursive: true })
  await rm(target, { recursive: true, force: true })
  if (stat.isDirectory())
    await cp(source, target, { recursive: true, dereference: true })
  else await writeFile(target, await readFile(source))
}
