import assert from 'node:assert/strict'
import test from 'node:test'
import { classifySkillPortability } from './classifySkillPortability'
import { stripAnthropicOnlyFields } from './transformers/stripAnthropicOnlyFields'

void test('standard frontmatter is portable', () => {
  const finding = classifySkillPortability(
    '/library/portable/SKILL.md',
    '---\nname: portable\ndescription: Standard skill\nlicense: MIT\ncompatibility: node\nmetadata:\n  owner: test\n---\nBody\n',
  )
  assert.equal(finding.kind, 'portable')
})

void test('an indented multiline description is valid YAML', () => {
  const finding = classifySkillPortability(
    '/library/multiline/SKILL.md',
    '---\nname: multiline\ndescription:\n  A multiline description\n---\nBody\n',
  )
  assert.equal(finding.kind, 'portable')
})

void test('Anthropic fields are a Claude extension and leave the portable copy', () => {
  // The fields of code.claude.com/docs/en/skills that Agent Skills does not have.
  for (const field of [
    'when_to_use',
    'argument-hint',
    'arguments',
    'disable-model-invocation',
    'user-invocable',
    'allowed-tools',
    'disallowed-tools',
    'model',
    'effort',
    'context',
    'agent',
    'background',
    'hooks',
    'paths',
    'shell',
  ]) {
    const path = `/library/${field}/SKILL.md`
    const contents = `---\nname: claude-skill\ndescription: Claude extension\n${field}: value\n---\nBody\n`

    assert.equal(
      classifySkillPortability(path, contents).kind,
      'claude-extension',
      field,
    )
    assert.equal(
      classifySkillPortability(path, stripAnthropicOnlyFields(contents)).kind,
      'portable',
      field,
    )
  }
})

void test('command and triggers fields are target extensions', () => {
  const finding = classifySkillPortability(
    '/library/target/SKILL.md',
    '---\nname: target-skill\ndescription: Target extension\ncommand: run\ntriggers: [one]\n---\nBody\n',
  )
  assert.equal(finding.kind, 'target-extension')
})

void test('a namespaced logical name is a target extension', () => {
  const finding = classifySkillPortability(
    '/library/namespaced/SKILL.md',
    '---\nname: superpowers:systematic-debugging\ndescription: Namespaced skill\n---\nBody\n',
  )
  assert.equal(finding.kind, 'target-extension')
})

void test('fixture paths are explained instead of reported as invalid', () => {
  const finding = classifySkillPortability(
    '/library/fixtures/broken/SKILL.md',
    'not yaml',
  )
  assert.equal(finding.kind, 'fixture')
})

void test('malformed YAML and unknown fields are invalid', () => {
  assert.equal(
    classifySkillPortability(
      '/library/broken/SKILL.md',
      '---\nname broken\n---\nBody',
    ).kind,
    'invalid',
  )
  assert.equal(
    classifySkillPortability(
      '/library/unknown/SKILL.md',
      '---\nname: unknown\ndescription: Unknown field\nimaginary: true\n---\nBody',
    ).kind,
    'invalid',
  )
})
