import type { ToStopCommandInput } from './types/ToStopCommandInput'

/** Names the unit, not its path, because its file can be gone already. */
export const toStopCommand = ({
  platform,
  unitFile,
  uid,
}: ToStopCommandInput): string[] =>
  platform === 'launchd'
    ? [
        'launchctl',
        'bootout',
        `gui/${String(uid)}/${unitFile.replace(/\.plist$/u, '')}`,
      ]
    : ['systemctl', '--user', 'stop', unitFile]
