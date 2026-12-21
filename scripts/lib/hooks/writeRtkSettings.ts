import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

export const writeRtkSettings = async (command?: string): Promise<string> => {
  const directory = await mkdtemp(path.join(tmpdir(), 'hooks-rtk-'))
  const file = path.join(directory, 'settings.json')
  const hooks = command ? [{ type: 'command', command }] : []
  await writeFile(
    file,
    JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks }] } }),
  )
  return file
}
