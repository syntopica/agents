import assert from 'node:assert/strict'
import test from 'node:test'
import { createRollout } from './fixtures/createRollout'
import { readRolloutHeader } from './readRolloutHeader'

void test('a session_meta header yields only its session id', async () => {
  const path = await createRollout(
    '\n{"type":"session_meta","payload":{"id":"session-123","secret":"ignored"}}\n{"type":"event_msg","payload":{"message":"private"}}\n',
  )

  const result = await readRolloutHeader(path)

  assert.deepEqual(result, {
    path,
    status: 'ok',
    sessionId: 'session-123',
    summary: 'valid session_meta header',
  })
  assert.equal(JSON.stringify(result).includes('private'), false)
  assert.equal(JSON.stringify(result).includes('secret'), false)
})

void test('malformed JSON is reported without returning content', async () => {
  const path = await createRollout('{broken-json\n')

  const result = await readRolloutHeader(path)

  assert.equal(result.status, 'malformed')
  assert.equal(result.summary, 'first record is not valid JSON')
})

void test('a first usable record other than session_meta is malformed', async () => {
  const path = await createRollout('{"type":"event_msg","payload":{}}\n')

  const result = await readRolloutHeader(path)

  assert.equal(result.status, 'malformed')
  assert.equal(result.summary, 'first record is not session_meta')
})

void test('a valid header longer than 64 KiB is read', async () => {
  const path = await createRollout(
    `${JSON.stringify({
      type: 'session_meta',
      payload: { id: 'long', base_instructions: 'x'.repeat(70_000) },
    })}\n`,
  )

  const result = await readRolloutHeader(path)

  assert.equal(result.status, 'ok')
  assert.equal(result.sessionId, 'long')
})

void test('a header longer than 1 MiB is not read and not called malformed', async () => {
  const path = await createRollout(`{"x":"${'x'.repeat(1_048_576)}"}\n`)

  const result = await readRolloutHeader(path)

  assert.equal(result.status, 'unread')
  assert.equal(result.summary, 'header exceeds 1 MiB')
})
