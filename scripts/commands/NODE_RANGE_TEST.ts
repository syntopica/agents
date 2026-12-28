import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ROOT } from '../constants/ROOT'

void test('pnpm install refuses a Node.js version outside the engines range', async (t) => {
  const checkout = await mkdtemp(join(tmpdir(), 'node-range-'))
  t.after(() => rm(checkout, { recursive: true }))
  await copyFile(
    join(ROOT, 'pnpm-workspace.yaml'),
    join(checkout, 'pnpm-workspace.yaml'),
  )
  const install = async (node: string) => {
    await writeFile(
      join(checkout, 'package.json'),
      JSON.stringify({ name: 'node-range', private: true, engines: { node } }),
    )
    return spawnSync('pnpm', ['install', '--offline'], {
      cwd: checkout,
      encoding: 'utf8',
    })
  }

  const refused = await install('>=999')
  assert.notEqual(refused.status, 0)
  assert.match(refused.stdout + refused.stderr, /UNSUPPORTED_ENGINE/u)

  const accepted = await install('>=22')
  assert.equal(accepted.status, 0, accepted.stdout + accepted.stderr)
})
