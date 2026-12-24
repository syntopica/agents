import { ESLint } from 'eslint'
import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { ROOT } from '../constants/ROOT'

void test('the library may not import from the commands', async () => {
  const eslint = new ESLint({
    cwd: ROOT,
    ruleFilter: ({ ruleId }) => ruleId === 'boundaries/dependencies',
  })
  const lint = async (file: string, imported: string) => {
    const [result] = await eslint.lintText(
      `import { main } from '${imported}'\n\nvoid main()\n`,
      { filePath: path.join(ROOT, file) },
    )
    return result?.messages.map(({ ruleId }) => ruleId)
  }

  assert.deepEqual(
    await lint(
      'scripts/lib/hooks/runStopGate.ts',
      '../../commands/agentDoctor',
    ),
    ['boundaries/dependencies'],
  )
  assert.deepEqual(
    await lint('scripts/bin/run-agent-doctor.ts', '../commands/agentDoctor'),
    [],
  )
})
