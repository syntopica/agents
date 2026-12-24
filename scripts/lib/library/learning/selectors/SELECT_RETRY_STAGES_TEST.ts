import assert from 'node:assert/strict'
import test from 'node:test'
import { planLoopStages } from '../../cli/planLoopStages'
import { selectRetryStages } from './selectRetryStages'

void test('a retry starts at the first failure and classifies only when it must', () => {
  const stages = planLoopStages({
    learningDir: '/learning',
    dryRun: false,
    classifyCommand: 'classify',
    hasProcedures: true,
  })
  const retry = (...failed: string[]) =>
    selectRetryStages(stages, failed).map(({ name }) => name)
  const afterClassify = [
    'Triggers',
    'Router audit',
    'Propose',
    'Auto-park',
    'Descriptions',
  ]

  assert.deepEqual(retry('Classify', 'Propose'), ['Classify', ...afterClassify])
  assert.deepEqual(retry('Observe codex'), ['Observe codex', ...afterClassify])
  assert.equal(retry('Observe').length, stages.length)
  assert.deepEqual(retry('Propose'), afterClassify.slice(2))
  assert.deepEqual(retry(), [])
})
