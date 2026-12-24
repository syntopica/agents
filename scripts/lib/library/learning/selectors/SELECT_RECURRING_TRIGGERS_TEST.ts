import assert from 'node:assert/strict'
import test from 'node:test'
import { selectRecurringTriggers } from './selectRecurringTriggers'

void test("a phrase sharing vocabulary with the skill's other phrases is kept", () => {
  const { kept } = selectRecurringTriggers({
    'core/invoice-quarter-close': [
      'ordena las facturas repetidas del archivo',
      'cuenta las facturas nuevas del archivo',
    ],
  })
  assert.equal(kept['core/invoice-quarter-close']?.length, 2)
})

void test('a stray phrase with no shared vocabulary is dropped, not learned', () => {
  const { kept, dropped } = selectRecurringTriggers({
    'frontend-design': [
      'cambia el design de la tarjeta de ejemplo',
      'compara el design de la tabla de ejemplo',
      'convierte la receta de tomate a texto',
    ],
  })
  const droppedList = dropped['frontend-design']
  assert.ok(droppedList)
  assert.equal(droppedList.length, 1)
  assert.match(droppedList[0] ?? '', /tomate/)
  assert.equal(kept['frontend-design']?.length, 2)
})

void test('a single phrase naming the skill is enough on its own', () => {
  const { kept } = selectRecurringTriggers({
    codex: ['prueba codex con el ejemplo pequeno'],
  })
  assert.equal(kept['codex']?.length, 1)
})

void test('a single phrase that does not name the skill is unconfirmed and dropped', () => {
  const { dropped } = selectRecurringTriggers({
    'computer-use': ['la lista de ejemplo sale vacia'],
  })
  assert.equal(dropped['computer-use']?.length, 1)
})
