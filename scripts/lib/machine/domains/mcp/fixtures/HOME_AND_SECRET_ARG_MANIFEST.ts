import { everyClientManifest } from './everyClientManifest'

export const HOME_AND_SECRET_ARG_MANIFEST = everyClientManifest({
  transport: 'stdio',
  command: '${HOME}/bin/probe',
  args: ['--key', { from_env: 'PROBE_KEY' }, '${HOME}/data'],
})
