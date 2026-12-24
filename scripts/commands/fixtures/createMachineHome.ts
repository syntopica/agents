import { copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'
import { everyClientManifest } from '../../lib/machine/domains/mcp/fixtures/everyClientManifest'

/** A home with an instance that wants one MCP server on every client. */
export const createMachineHome = async () => {
  const home = await mkdtemp(join(tmpdir(), 'machine-home-'))
  const instance = join(home, 'machine')
  await mkdir(instance)
  await writeFile(
    join(instance, 'mcp.json'),
    JSON.stringify(everyClientManifest({ transport: 'stdio', command: 'x' })),
  )
  await copyFile(
    join(ROOT, 'examples', 'machine', 'security.json'),
    join(instance, 'security.json'),
  )

  return home
}
