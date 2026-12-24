import { ROOT } from '../../constants/ROOT'
import { runMachineCommandIn } from './runMachineCommandIn'
import type { MachineRun } from './types/MachineRun'
import type { RunMachineCommandInInput } from './types/RunMachineCommandInInput'

/** Runs the real command of this checkout against a temporary home. */
export const runMachineCommand = (
  home: string,
  command: RunMachineCommandInInput['command'],
  ...args: string[]
): MachineRun => runMachineCommandIn({ checkout: ROOT, home, command, args })
