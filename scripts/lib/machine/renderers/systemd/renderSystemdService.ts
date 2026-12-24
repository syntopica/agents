import type { ServiceDefinition } from '../../domains/services/types/ServiceDefinition'
import { toShellCommand } from '../launchd/toShellCommand'
import { escapeSystemdArgument } from './escapeSystemdArgument'

export const renderSystemdService = (service: ServiceDefinition): string => {
  const command = toShellCommand(
    {
      ...service,
      command: escapeSystemdArgument(service.command),
      workingDirectory: escapeSystemdArgument(service.workingDirectory),
      ...(service.logPath === undefined
        ? {}
        : { logPath: escapeSystemdArgument(service.logPath) }),
    },
    '%h',
  )

  return [
    '[Unit]',
    `Description=${service.name}`,
    '',
    '[Service]',
    // systemd refuses Restart=always on a oneshot unit.
    `Type=${service.keepAlive === true ? 'simple' : 'oneshot'}`,
    `WorkingDirectory=%h/${service.workingDirectory.replaceAll('%', '%%')}`,
    `ExecStart=/bin/sh -lc '${command}'`,
    ...(service.keepAlive === true ? ['Restart=always'] : []),
    '',
    '[Install]',
    `WantedBy=${service.runAtLoad === true ? 'default.target' : 'timers.target'}`,
    '',
  ].join('\n')
}
