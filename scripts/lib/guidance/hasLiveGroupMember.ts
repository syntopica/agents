import { execFileSync } from 'node:child_process'

/** Whether a process group still has a member that is not a zombie; true when `ps` cannot tell. */
export const hasLiveGroupMember = (groupId: number): boolean => {
  try {
    return execFileSync('/bin/ps', ['-axo', 'pgid=,stat='], {
      encoding: 'utf8',
    })
      .split('\n')
      .map((line) => line.trim().split(/\s+/u))
      .some(([group, state]) => {
        return Number(group) === groupId && state?.startsWith('Z') !== true
      })
  } catch {
    return true
  }
}
