import type { MachineStatus } from '../../../types/MachineStatus'
import type { PluginChange } from './PluginChange'

export type PluginsPlan =
  | { ok: true; changes: PluginChange[] }
  | { ok: false; status: MachineStatus; messages: string[] }
