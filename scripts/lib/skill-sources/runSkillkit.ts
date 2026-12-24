import { spawnSync } from 'node:child_process'

export const runSkillkit = (args: string[]) => {
  const { error, status, stdout, stderr } = spawnSync('skillkit', args, {
    encoding: 'utf8',
    stdio: 'pipe',
  })
  if (error !== undefined)
    throw new Error(`skillkit did not start: ${error.message}`)
  if (stdout.trim() !== '') console.log(stdout.trim())
  if (status !== 0)
    throw new Error(
      [`skillkit exited with ${String(status)}`, stderr.trim()]
        .filter(Boolean)
        .join(': '),
    )
}
