import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'
import { SKILL_SOURCE_REFRESH_FIXTURE } from './constants/SKILL_SOURCE_REFRESH_FIXTURE'
import { createSkillSourceManifestFixture } from './createSkillSourceManifestFixture'
import { refreshSkillSourceManifest } from './refreshSkillSourceManifest'

void test('only the moved source is repinned, also when two share a commit', async () => {
  const { OLD, NEW, manifestText, onlyBetterUiMoved } =
    SKILL_SOURCE_REFRESH_FIXTURE
  const { root, path } = await createSkillSourceManifestFixture(manifestText)

  const changes = await refreshSkillSourceManifest(
    path,
    onlyBetterUiMoved,
    (repin) => `${repin.id} ${repin.fromCommit} ${repin.toCommit}`,
  )

  assert.deepEqual(changes, [`better-ui ${OLD} ${NEW}`])
  const last = manifestText.lastIndexOf(OLD)
  assert.equal(
    await readFile(path, 'utf8'),
    manifestText.slice(0, last) + NEW + manifestText.slice(last + OLD.length),
  )
  assert.deepEqual(await readdir(root), ['skills.json'])
})

void test('an up-to-date manifest is left alone', async () => {
  const { OLD, manifestText } = SKILL_SOURCE_REFRESH_FIXTURE
  const { path } = await createSkillSourceManifestFixture(manifestText)

  const changes = await refreshSkillSourceManifest(
    path,
    () => OLD,
    () => assert.fail('nothing moved'),
  )

  assert.deepEqual(changes, [])
  assert.equal(await readFile(path, 'utf8'), manifestText)
})

void test('a failed HEAD or diff stops before the manifest is written', async () => {
  const { NEW, manifestText, onlyBetterUiMoved } = SKILL_SOURCE_REFRESH_FIXTURE
  const { root, path } = await createSkillSourceManifestFixture(manifestText)

  await assert.rejects(
    refreshSkillSourceManifest(
      path,
      (source) => (source === 'syntopica/tadu' ? NEW : undefined),
      () => '',
    ),
    /better-ui: upstream HEAD of example\/better-ui is unavailable/,
  )
  await assert.rejects(
    refreshSkillSourceManifest(path, onlyBetterUiMoved, () => {
      throw new Error('cannot show what changed')
    }),
    /cannot show what changed/,
  )

  assert.equal(await readFile(path, 'utf8'), manifestText)
  assert.deepEqual(await readdir(root), ['skills.json'])
})

void test('reviewed security exceptions are not carried to a new commit', async () => {
  const { manifestText, onlyBetterUiMoved } = SKILL_SOURCE_REFRESH_FIXTURE
  const text = manifestText.replace(
    '"targets": ["claude", "codex"]',
    `"targets": ["claude", "codex"],
      "securityExceptions": [
        {
          "skill": "better-ui",
          "ruleId": "SK001",
          "file": "SKILL.md",
          "line": 3,
          "reason": "The flagged command is a documented example."
        }
      ]`,
  )
  const { path } = await createSkillSourceManifestFixture(text)

  await assert.rejects(
    refreshSkillSourceManifest(path, onlyBetterUiMoved, () => ''),
    /better-ui: security exceptions were reviewed at b739a8a/,
  )
  assert.equal(await readFile(path, 'utf8'), text)
})

void test('an invalid manifest is refused', async () => {
  const { OLD } = SKILL_SOURCE_REFRESH_FIXTURE
  const { path } = await createSkillSourceManifestFixture('{ "version": 1 }')

  await assert.rejects(
    refreshSkillSourceManifest(
      path,
      () => OLD,
      () => '',
    ),
    /needs a sources array/,
  )
})
