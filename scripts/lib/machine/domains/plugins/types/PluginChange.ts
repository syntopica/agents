import type { PluginProfile } from './PluginProfile'

export interface PluginChange {
  operation:
    'add-marketplace' | 'install' | 'remove' | 'pin' | 'enable' | 'disable'
  id: string
  detail: string
  profile?: PluginProfile
}
