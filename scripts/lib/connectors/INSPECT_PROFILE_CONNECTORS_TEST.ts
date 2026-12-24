import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { inspectProfileConnectors } from './inspectProfileConnectors'
import type { ConnectorDefinition } from './types/ConnectorDefinition'

void test('an enabled Codex HTTP connector is healthy only when its endpoint answers', async () => {
  const server = createServer((_request, response) => {
    response.statusCode = 401
    response.end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const definition: ConnectorDefinition = {
    id: 'remote',
    match: 'remote',
    profiles: ['codex'],
    ownership: 'machine',
    probe: 'http-mcp',
    criticality: 'required',
    endpoint: `http://127.0.0.1:${String(address.port)}/mcp`,
  }
  const inspect = () =>
    inspectProfileConnectors(
      'codex',
      [definition],
      '/test-home',
      new Map(),
      () =>
        Promise.resolve(JSON.stringify([{ name: 'remote', enabled: true }])),
    )

  const [protectedEndpoint] = await inspect()
  assert.equal(protectedEndpoint?.status, 'healthy')
  assert.match(protectedEndpoint.summary, /sign-in not checked/)

  await new Promise((resolve) => server.close(resolve))
  const [dead] = await inspect()
  assert.equal(dead?.status, 'failed')
  assert.equal(dead.summary, 'connector request failed')
})
