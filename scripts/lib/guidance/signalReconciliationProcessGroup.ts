import { hasLiveGroupMember } from './hasLiveGroupMember'

export const signalReconciliationProcessGroup = (
  ownedGroupId: number,
  signal: NodeJS.Signals | 0,
): boolean => {
  try {
    process.kill(-ownedGroupId, signal)
    return true
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (code === 'ESRCH') return false
    // macOS answers EPERM for a group whose members are dead but not reaped.
    if (code === 'EPERM' && !hasLiveGroupMember(ownedGroupId)) return false
    throw error
  }
}
