import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { platform } from 'node:os'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { hasLiveGroupMember } from './hasLiveGroupMember'
import { signalReconciliationProcessGroup } from './signalReconciliationProcessGroup'

void test(
  'a process group that holds only dead processes counts as gone',
  { skip: platform() !== 'darwin' && 'only macOS answers EPERM here' },
  async (t) => {
    // The parent leaves its exited child unreaped, alone in a group of its own.
    const parent = spawn('/usr/bin/python3', [
      '-I',
      '-c',
      `import os,time
read,write=os.pipe()
pid=os.fork()
if pid==0:
    os.setpgid(0,0)
    os._exit(0)
os.close(write)
os.read(read,1)
print(pid,flush=True)
time.sleep(120)`,
    ])
    t.after(() => parent.kill('SIGKILL'))
    const [line] = (await once(parent.stdout, 'data')) as [Buffer]
    const groupId = Number(line.toString('utf8').trim())
    assert.ok(groupId)
    while (hasLiveGroupMember(groupId)) await setTimeout(25)

    assert.throws(() => process.kill(-groupId, 0), { code: 'EPERM' })
    assert.equal(signalReconciliationProcessGroup(groupId, 'SIGTERM'), false)
  },
)

void test('a live process group that refuses the signal still fails', (t) => {
  t.mock.method(process, 'kill', () => {
    throw Object.assign(new Error('refused'), { code: 'EPERM' })
  })
  const child = spawn('/bin/sleep', ['60'], { detached: true })
  const groupId = child.pid
  assert.ok(groupId)
  t.after(() => child.kill('SIGKILL'))

  assert.equal(hasLiveGroupMember(groupId), true)
  assert.throws(() => signalReconciliationProcessGroup(groupId, 'SIGTERM'), {
    code: 'EPERM',
  })
})
