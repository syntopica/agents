import assert from 'node:assert/strict'
import test from 'node:test'
import { joinWrappedLines } from './joinWrappedLines'

void test('a folded, literal or wrapped value becomes one line of its field', () => {
  assert.deepEqual(
    joinWrappedLines(
      [
        'name: one',
        'description: >-',
        '  first',
        '  second',
        '',
        'note: |',
        '  third',
        'plain: starts here',
        '  and ends here',
      ].join('\r\n'),
    ),
    [
      'name: one',
      'description: first second',
      'note: third',
      'plain: starts here and ends here',
    ],
  )
})
