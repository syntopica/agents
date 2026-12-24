import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { SRC_SKILLS_DIR } from '../../constants/SRC_SKILLS_DIR'
import { FAKE_PLAYWRIGHT } from './fixtures/FAKE_PLAYWRIGHT'

void test('the control count labels a bare input and refuses a redirected page', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'count-controls-'))
  t.after(() => rm(root, { recursive: true }))
  const script = join(root, 'count-controls.mjs')
  await copyFile(
    join(SRC_SKILLS_DIR, 'core/ui-improvement-loop/scripts/count-controls.mjs'),
    script,
  )
  await writeFile(join(root, 'playwright.mjs'), FAKE_PLAYWRIGHT)
  const count = (path: string) =>
    spawnSync(process.execPath, [script, 'state.json', path], {
      encoding: 'utf8',
      env: { BASE_URL: 'http://localhost:3000' },
    })

  const counted = count('/orders?page=2')
  assert.equal(counted.status, 0, counted.stderr)
  assert.deepEqual(JSON.parse(counted.stdout), {
    controlsAboveData: 3,
    firstDataTop: 100,
    labels: ['Search', 'Save', 'checkbox'],
  })

  const slashed = count('/slashed/')
  assert.equal(slashed.status, 0, slashed.stderr)

  const redirected = count('/expired')
  assert.notEqual(redirected.status, 0)
  assert.equal(redirected.stdout, '')
  assert.match(redirected.stderr, /\/expired redirected to \/login/u)
})
