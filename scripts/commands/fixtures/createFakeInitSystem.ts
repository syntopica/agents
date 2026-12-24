import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Stands in for launchctl and systemctl in `<home>/bin`, which
 * `runMachineCommand` puts first on the search path, and logs every call.
 */
export const createFakeInitSystem = async (home: string) => {
  const log = join(home, 'init.log')
  await mkdir(join(home, 'bin'))

  for (const name of ['launchctl', 'systemctl']) {
    await writeFile(
      join(home, 'bin', name),
      `#!/bin/sh\necho "$@" >> '${log}'\n`,
      { mode: 0o755 },
    )
  }

  return { log }
}
