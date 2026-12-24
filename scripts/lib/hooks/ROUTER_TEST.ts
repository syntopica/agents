import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { laneFromContext } from '../library/learning/laneFromContext'
import { LANE_MARKERS } from './constants/LANE_MARKERS'
import { ROUTER_FIXTURES } from './constants/ROUTER_FIXTURES'
import { runRouterHook } from './runRouterHook'

/**
 * Exercises the shipped hook end to end. Fixtures are invented
 * prompts in the phrasing people really use, never copies of a conversation.
 */

void test('every fixture prompt reaches its lane', () => {
  const routedCount = Object.values(ROUTER_FIXTURES.routes).flat().length
  assert.equal(
    routedCount + ROUTER_FIXTURES.silent.prompts.length,
    ROUTER_FIXTURES.phraseCount,
  )
  assert.equal(ROUTER_FIXTURES.sourceAssociationCount, 144)
  for (const [lane, prompts] of Object.entries(ROUTER_FIXTURES.routes)) {
    for (const prompt of prompts) {
      const directive = runRouterHook(prompt)
      assert.equal(
        laneFromContext(directive ?? undefined),
        lane,
        `wrong lane for: ${prompt}`,
      )
    }
  }
})

void test('acknowledgements and ordinary work stay silent', () => {
  for (const prompt of ROUTER_FIXTURES.silent.prompts) {
    assert.equal(runRouterHook(prompt), null, `expected silence for: ${prompt}`)
  }
})

void test('the word changelog alone does not start a release', () => {
  for (const prompt of [
    'vale haz un changelog de las ultimas cosas que hicimos',
    'read the Claude Code changelog and check whether agent teams exist',
  ]) {
    assert.equal(runRouterHook(prompt), null, `expected silence for: ${prompt}`)
  }
  assert.match(
    String(runRouterHook('genera el changelog de la release')),
    new RegExp(LANE_MARKERS['release'] ?? 'brp-release'),
  )
})

void test('plural and inflected failures reach the debug lane', () => {
  for (const prompt of [
    'los tests fallan en ci',
    'los botones no funcionan',
    'los filtros siguen rotos',
    'las fotos no cargan',
    'están rotas las etiquetas',
    'la app crashea al abrir',
  ]) {
    assert.equal(
      laneFromContext(runRouterHook(prompt) ?? undefined),
      'debug',
      `wrong lane for: ${prompt}`,
    )
  }
})

void test('browser tests, commits and code contracts stay silent', () => {
  for (const prompt of [
    'arregla los tests de playwright',
    'escribe un test e2e con playwright para el login',
    'prueba https://example.com con playwright',
    'los commits estan listos, hay que mandarlos a main',
    'migra los contratos a typescript',
    'convierte los contratos a zod',
  ]) {
    assert.equal(runRouterHook(prompt), null, `expected silence for: ${prompt}`)
  }
})

void test('real contracts and captured traffic still reach their lanes', () => {
  for (const [prompt, lane] of [
    ['haz un contrato a Sevilla', 'contract-ops'],
    [
      'los contratos están firmados, hay que mandarlos a Sevilla',
      'contract-ops',
    ],
    ['cambia el scraping de playwright por http', 'traffic-client'],
    ['cambia playwright por peticiones directas', 'traffic-client'],
    ['usa el fichero HAR para hacer el cliente', 'traffic-client'],
  ] as const) {
    assert.equal(
      laneFromContext(runRouterHook(prompt) ?? undefined),
      lane,
      `wrong lane for: ${prompt}`,
    )
  }
})

void test('private patterns come only from the instance directory', () => {
  const prompt = 'mira el resumen de Zutano'
  const dir = mkdtempSync(path.join(tmpdir(), 'router-patterns-'))
  const file = path.join(dir, 'router-patterns.json')
  try {
    assert.equal(runRouterHook(prompt), null)
    assert.equal(runRouterHook(prompt, undefined, dir), null, 'no file')
    writeFileSync(
      file,
      JSON.stringify({ 'stakeholder-recap': 'zutano', debug: '(', mail: 3 }),
    )
    assert.match(
      String(runRouterHook(prompt, undefined, dir)),
      new RegExp(LANE_MARKERS['stakeholder-recap'] ?? 'stakeholder-recap'),
    )
    assert.equal(
      laneFromContext(
        runRouterHook('la web no funciona', undefined, dir) ?? undefined,
      ),
      'debug',
      'a broken entry must not switch its lane off',
    )
    writeFileSync(file, '{')
    assert.equal(runRouterHook(prompt, undefined, dir), null, 'broken file')
  } finally {
    rmSync(dir, { recursive: true })
  }
})

void test('a lane fires at most once per session', () => {
  const prompt = ROUTER_FIXTURES.routes['debug']?.[0]
  assert.ok(prompt, 'debug lane needs at least one fixture prompt')
  const first = `router-test-${randomUUID()}`
  const second = `router-test-${randomUUID()}`
  try {
    assert.notEqual(
      runRouterHook(prompt, first),
      null,
      'first prompt in a session must route',
    )
    assert.equal(
      runRouterHook(prompt, first),
      null,
      'repeat in the same session must stay silent',
    )
    assert.notEqual(
      runRouterHook(prompt, second),
      null,
      'a new session must route again',
    )
  } finally {
    for (const id of [first, second]) {
      rmSync(path.join(tmpdir(), `claude-skill-router-${id}`), { force: true })
    }
  }
})

void test('machine-generated payloads never route', () => {
  assert.equal(
    runRouterHook('<task-notification>done</task-notification>'),
    null,
  )
})

void test('malformed stdin does not crash the hook', () => {
  const hook = path.join(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'),
    'src/hooks/user-prompt-skill-router.sh',
  )
  assert.equal(
    execFileSync('bash', [hook], {
      input: 'not json',
      encoding: 'utf8',
    }).trim(),
    '',
  )
})
