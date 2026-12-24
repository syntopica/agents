import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runCommandInHome } from './fixtures/runCommandInHome'

void test('library:classify keeps the previous list when nothing was classified', async () => {
  const home = await mkdtemp(join(tmpdir(), 'library-classify-'))
  const procedures = join(home, 'procedures.json')
  const anchors = join(home, 'procedure-anchors.txt')
  const previous = '[{"name":"read messages","requests":2,"projects":1}]\n'
  await writeFile(join(home, 'requests.jsonl'), '{"text":"read them"}\n')
  await writeFile(anchors, 'read messages\n')
  const classify = (command: string) =>
    runCommandInHome(
      home,
      'run-library-classify.ts',
      '--learning',
      home,
      '--min',
      '1',
      '--command',
      command,
    )

  // An unreadable list and an empty one must not empty the anchors either.
  for (const contents of [previous, '[]\n', '{ broken']) {
    await writeFile(procedures, contents)
    assert.equal(classify('exit 1').status, 1)
    assert.equal(await readFile(procedures, 'utf8'), contents)
    assert.equal(await readFile(anchors, 'utf8'), 'read messages\n')
  }

  const { status, stderr } = classify(
    `echo '{"requests":[{"procedure":"send a report"}]}'`,
  )
  assert.equal(status, 0, stderr)
  assert.match(await readFile(procedures, 'utf8'), /send a report/u)
})
