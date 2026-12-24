import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { ROOT } from '../../constants/ROOT'
import type { RunReport } from '../../lib/machine/types/RunReport'
import type { MachineRun } from './types/MachineRun'
import type { RunMachineCommandInInput } from './types/RunMachineCommandInInput'

/** Runs the real command against a temporary home, with nothing inherited. */
export const runMachineCommandIn = ({
  checkout,
  home,
  command,
  args,
}: RunMachineCommandInInput): MachineRun => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [
      '--import',
      import.meta.resolve('tsx'),
      join(ROOT, 'scripts', 'bin', `run-machine-${command}.ts`),
      '--json',
      ...args,
    ],
    {
      cwd: checkout,
      encoding: 'utf8',
      env: {
        PATH: `${join(home, 'bin')}:${process.env['PATH'] ?? ''}`,
        HOME: home,
        AGENTS_MACHINE_DIR: join(home, 'machine'),
      },
    },
  )

  return {
    status,
    stderr,
    report: stdout === '' ? undefined : (JSON.parse(stdout) as RunReport),
  }
}
