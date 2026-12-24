import type { ToReloadCommandsInput } from './types/ToReloadCommandsInput'
import type { ToReloadCommandsResult } from './types/ToReloadCommandsResult'

/**
 * Commands that make the init system pick up one freshly written unit file.
 * launchd needs a bootout (tolerated to fail when the job was never loaded)
 * followed by a bootstrap; systemd needs a daemon-reload (issued once by the
 * caller) plus enabling and starting the unit that drives the service - the
 * timer when one exists, the service unit otherwise. The service is restarted,
 * because `enable --now` leaves one that already runs on its old command.
 */
export const toReloadCommands = ({
  platform,
  unitPath,
  unitFile,
  uid,
  hasTimer,
}: ToReloadCommandsInput): ToReloadCommandsResult[] => {
  if (platform === 'launchd') {
    return [
      {
        argv: ['launchctl', 'bootout', `gui/${String(uid)}`, unitPath],
        tolerateFailure: true,
      },
      {
        argv: ['launchctl', 'bootstrap', `gui/${String(uid)}`, unitPath],
        tolerateFailure: false,
      },
    ]
  }

  if (unitFile.endsWith('.service') && hasTimer) {
    return []
  }

  if (unitFile.endsWith('.timer')) {
    return [
      {
        argv: ['systemctl', '--user', 'enable', '--now', unitFile],
        tolerateFailure: false,
      },
    ]
  }

  return [
    {
      argv: ['systemctl', '--user', 'enable', unitFile],
      tolerateFailure: false,
    },
    {
      argv: ['systemctl', '--user', 'restart', unitFile],
      tolerateFailure: false,
    },
  ]
}
