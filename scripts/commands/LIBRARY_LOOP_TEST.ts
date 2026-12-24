import assert from 'node:assert/strict'
import { access, readdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { LANE_SKILLS } from '../lib/library/learning/constants/LANE_SKILLS'
import { createLoopHome } from './fixtures/createLoopHome'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('library:loop without a classifier skips Propose and stays in its folder', async () => {
  const home = await createLoopHome(LANE_SKILLS)
  const learning = join(home, 'trial')

  const { status, stdout } = runCommandInHome(
    home,
    'run-library-loop.ts',
    '--learning',
    learning,
  )

  const [report = ''] = await readdir(join(learning, 'reports'))
  const contents = await readFile(join(learning, 'reports', report), 'utf8')
  assert.equal(status, 0, `${stdout}\n${contents}`)
  assert.match(contents, /## Propose\n\nskipped: /u)
  for (const file of [
    'requests.jsonl',
    'transcript-index.json',
    'trigger-phrases.json',
    'router-audit.json',
  ])
    await access(join(learning, file))
  await assert.rejects(access(join(home, '.agents-learning')))
})

void test('a failed stage is repeated by a later poll, and the finished ones are not', async () => {
  // No lane has its skill, so the router audit fails at once instead of probing.
  const home = await createLoopHome({})
  const learning = join(home, '.agents-learning')
  const reports = join(learning, 'reports')
  const poll = (classifier: string) =>
    runCommandInHome(
      home,
      'run-library-loop.ts',
      '--if-due',
      '7',
      '--classify-command',
      classifier,
    )

  assert.equal(poll('exit 1').status, 1)
  assert.match(poll('exit 1').stdout, /^skipped: /u)

  // The same failed run, a day ago.
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)
  const statePath = join(learning, 'loop-state.json')
  const [report = ''] = await readdir(reports)
  await rename(
    join(reports, report),
    join(reports, `${yesterday}-library-loop.md`),
  )
  await writeFile(
    statePath,
    (await readFile(statePath, 'utf8')).replace(
      /\d{4}-\d{2}-\d{2}/u,
      yesterday,
    ),
  )

  poll(`echo '{"requests":[{"procedure":"send a report"}]}'`)
  const contents = await readFile(join(reports, report), 'utf8')
  assert.match(contents, /## Retry\n\nattempt 2 of 3/u)
  assert.match(contents, /## Classify\n\nrequests classified: 1/u)
  assert.doesNotMatch(contents, /## Observe/u)
})
