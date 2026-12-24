import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { listFilesRecursive } from '../lib/fs/operations/listFilesRecursive'
import { runCommandWithEnv } from './fixtures/runCommandWithEnv'

void test('every rule an Antigravity skill names is a file rules:compile writes', async () => {
  const output = await mkdtemp(join(tmpdir(), 'skills-antigravity-'))
  for (const bin of ['run-compile-rules.ts', 'run-compile-skills.ts']) {
    const { status, stderr } = runCommandWithEnv(
      { AGENTS_DIST_DIR: output },
      bin,
    )
    assert.equal(status, 0, stderr)
  }
  const rules = new Set(
    await listFilesRecursive(join(output, 'global', '.agent', 'rules')),
  )

  const references: string[] = []
  for (const file of await listFilesRecursive(
    join(output, 'skills-antigravity'),
  )) {
    if (!file.endsWith('SKILL.md')) continue
    const content = await readFile(file, 'utf8')
    assert.doesNotMatch(content, /@rules\/[\w./-]+\.mdc/, file)
    for (const [, name] of content.matchAll(
      /~\/\.gemini\/config\/rules\/([\w-]+\.md)/g,
    ))
      references.push(String(name))
  }
  assert.notEqual(references.length, 0)
  for (const name of references)
    assert.ok(rules.has(join(output, 'global', '.agent', 'rules', name)), name)
})

void test('a private skill needs no rules entry, and an unreadable map is an error', async () => {
  const root = await mkdtemp(join(tmpdir(), 'skills-private-'))
  const instance = join(root, 'private')
  const env = {
    AGENTS_DIST_DIR: join(root, 'dist'),
    AGENTS_INSTANCE_SKILLS_DIR: instance,
  }
  await mkdir(join(instance, 'core', 'private-notes'), { recursive: true })
  await writeFile(
    join(instance, 'core', 'private-notes', 'SKILL.md'),
    '---\nname: private-notes\ndescription: Private notes\n---\n\n# Notes\n',
  )

  const compiled = runCommandWithEnv(env, 'run-compile-skills.ts')
  assert.equal(compiled.status, 0, compiled.stderr)
  assert.match(
    await readFile(
      join(root, 'dist', 'skills', 'core', 'private-notes', 'SKILL.md'),
      'utf8',
    ),
    /# Notes/,
  )

  await writeFile(join(instance, 'skill-rules.map.json'), '{ "skills": ')
  assert.notEqual(runCommandWithEnv(env, 'run-compile-skills.ts').status, 0)
})
