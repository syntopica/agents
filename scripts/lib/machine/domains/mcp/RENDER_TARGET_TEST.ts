import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import test from 'node:test'
import { HOME_AND_SECRET_ARG_MANIFEST } from './fixtures/HOME_AND_SECRET_ARG_MANIFEST'
import { RENDERED_SECRET_ARG } from './fixtures/RENDERED_SECRET_ARG'
import { renderTarget } from './renderTarget'

for (const [target, arg] of RENDERED_SECRET_ARG) {
  void test(`${target} gets the home path and the referenced arg`, () => {
    const { servers } = renderTarget(HOME_AND_SECRET_ARG_MANIFEST, target, {
      PROBE_KEY: 'resolved',
    })
    assert.partialDeepStrictEqual(servers['probe'], {
      command: `${homedir()}/bin/probe`,
      args: ['--key', arg, `${homedir()}/data`],
    })
  })

  void test(`${target} reports an arg whose variable is not set`, () => {
    const rendered = renderTarget(HOME_AND_SECRET_ARG_MANIFEST, target, {})
    assert.deepEqual(rendered.servers, {})
    assert.deepEqual(rendered.missing, ['PROBE_KEY'])
    assert.deepEqual(rendered.skipped, ['probe'])
  })
}
