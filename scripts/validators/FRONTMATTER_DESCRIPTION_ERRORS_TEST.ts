import assert from 'node:assert/strict'
import test from 'node:test'
import { frontmatterDescriptionErrors } from './frontmatterDescriptionErrors'

void test('a description YAML cannot read, or reads only in part, is reported', () => {
  for (const [frontmatter, expected] of [
    ['description: Fixes builds: runs the check twice.', /not valid YAML/u],
    [
      'description: Fixes builds and\n  tests:\n  runs them twice.',
      /not valid YAML/u,
    ],
    ['description: "Fixes" builds and tests.', /not valid YAML/u],
    [
      'description: Fixes builds. Trigger when issue #1 is open. Do not use it.',
      /drops the text after " #"/u,
    ],
    ['name: fixer', /no description/u],
    ['description:', /not text/u],
    ['description: ""', /empty/u],
  ] as const) {
    const [error] = frontmatterDescriptionErrors(frontmatter)
    assert.match(error ?? '', expected, frontmatter)
  }
})

void test('quoted, wrapped and block descriptions are accepted', () => {
  for (const frontmatter of [
    'name: fixer\ndescription: Fixes builds and\n  tests, twice.',
    'description: "Fixes builds: twice, for issue #1."',
    'description: >\n  Fixes builds: twice,\n  for issue #1.',
  ])
    assert.deepEqual(frontmatterDescriptionErrors(frontmatter), [])
})
