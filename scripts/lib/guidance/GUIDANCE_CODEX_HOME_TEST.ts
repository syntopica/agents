import assert from 'node:assert/strict'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { applyGuidanceResult } from './applyGuidanceResult'
import { readGuidanceCodexDir } from './cli/readGuidanceCodexDir'
import { collectGuidanceSources } from './collectGuidanceSources'
import { createGuidanceProposalFixture } from './fixtures/createGuidanceProposalFixture'
import { readGuidanceDocuments } from './readGuidanceDocuments'
import { resolveGuidanceProposalOutput } from './resolveGuidanceProposalOutput'

void test('guidance reads, protects and writes the Codex folder it is given', async (t) => {
  const { root, options, result } = await createGuidanceProposalFixture()
  t.after(() => rm(root, { recursive: true, force: true }))
  const codexDir = join(root, 'other-codex')
  await mkdir(codexDir, { mode: 0o700 })
  await writeFile(join(codexDir, 'AGENTS.md'), 'Other Codex instructions.\n')
  const moved = { ...options, codexDir }

  const sources = await collectGuidanceSources(moved)
  assert.equal(
    sources.values['live/codex/AGENTS.md'],
    'Other Codex instructions.\n',
  )
  assert.equal(
    (await readGuidanceDocuments(moved)).contents.codexDocument,
    'Other Codex instructions.\n',
  )
  await assert.rejects(
    resolveGuidanceProposalOutput({
      ...moved,
      proposalOutput: join(codexDir, 'proposal.json'),
    }),
    /overlaps protected/u,
  )

  await applyGuidanceResult({ ...moved, runId: 'run-1', result })
  assert.equal(
    await readFile(join(codexDir, 'AGENTS.md'), 'utf8'),
    result.codexDocument,
  )
  assert.equal(
    await readFile(join(options.home, '.codex', 'AGENTS.md'), 'utf8'),
    'Original Codex instructions.\n',
  )
})

void test('CODEX_HOME applies unless --home names another home', () => {
  const env = { CODEX_HOME: '/work/codex' }
  assert.deepEqual(readGuidanceCodexDir([], env), { codexDir: '/work/codex' })
  assert.deepEqual(readGuidanceCodexDir([], { CODEX_HOME: ' ' }), {})
  assert.deepEqual(readGuidanceCodexDir(['--home', '/other'], env), {})
})
