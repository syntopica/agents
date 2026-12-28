import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ROOT } from '../constants/ROOT'

void test(
  'a new secret in the credential fixture file still fails the scan',
  {
    skip:
      spawnSync('gitleaks', ['version']).status === 0
        ? false
        : 'gitleaks is not installed',
  },
  async (t) => {
    const checkout = await mkdtemp(join(tmpdir(), 'secret-scan-'))
    t.after(() => rm(checkout, { recursive: true }))
    const directory = join(checkout, 'scripts/lib/machine/schemas')
    await mkdir(directory, { recursive: true })
    // Joined here so this file holds no string the scan would report.
    const fake = ['ghp', 'x7Kq2mVb9TzR4wLc8NdF1sHj6PyG3aUe5BoC'].join('_')
    await writeFile(
      join(directory, 'FIND_CREDENTIAL_LITERALS_TEST.ts'),
      `const token = '${fake}'\n`,
    )

    const scan = spawnSync(
      'gitleaks',
      [
        'dir',
        '--no-banner',
        '--redact',
        '--config',
        join(ROOT, '.gitleaks.toml'),
        '.',
      ],
      { cwd: checkout, encoding: 'utf8' },
    )
    assert.equal(scan.status, 1, scan.stderr)
    assert.match(scan.stderr, /leaks found: 1/u)
  },
)
