import assert from 'node:assert/strict'
import test from 'node:test'
import { replaceFrontmatter } from './replaceFrontmatter'

void test('dollar signs in the new frontmatter stay as they are written', () => {
  const next = 'name: b\ndescription: Costs $& and $1, or $100 today'

  assert.equal(
    replaceFrontmatter('---\nname: a\n---\nBody\n', next),
    `---\n${next}\n---\nBody\n`,
  )
})
